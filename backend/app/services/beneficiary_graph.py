from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Dict, List, Optional, Set, Tuple

import networkx as nx

from app.data.db import Database
from app.schemas.paysentry import BeneficiaryNetworkFeatures, GraphEdge, GraphNode

TWO_DP = Decimal("0.01")
ZERO = Decimal("0.00")


def _parse_iso_dt(value: str) -> datetime:
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _fmt(val: Decimal) -> str:
    return f"{val.quantize(TWO_DP, rounding=ROUND_HALF_UP):.2f}"


def build_synthetic_networkx_graph(db: Database) -> Tuple[nx.MultiDiGraph, Dict[str, dict]]:
    """Build a directed multigraph over the synthetic SQLite seed tables."""
    graph = nx.MultiDiGraph()
    node_meta: Dict[str, dict] = {}

    for row in db.get_all_synthetic_nodes():
        nid = row["node_id"]
        node_meta[nid] = row
        graph.add_node(
            nid,
            label=row["label"],
            node_type=row["node_type"],
            bank_label=row.get("bank_label"),
            flagged=bool(row.get("flagged")),
            synthetic_tag=row.get("synthetic_tag", "SYNTHETIC DEMO NODE"),
        )

    for edge in db.get_all_synthetic_edges():
        graph.add_edge(
            edge["source_id"],
            edge["target_id"],
            key=edge["tx_id"],
            tx_id=edge["tx_id"],
            amount_inr=edge["amount_inr"],
            timestamp=edge["timestamp"],
            channel=edge["channel"],
        )

    return graph, node_meta


def lookup_demo_beneficiary(db: Database, recipient_ref: str) -> Dict[str, object]:
    """Tool-safe lookup of a synthetic beneficiary handle in the local demo SQLite store."""
    normalized = (recipient_ref or "").strip().lower()
    if not normalized:
        return {
            "found": False,
            "recipient_ref": recipient_ref,
            "synthetic_notice": "Empty recipient reference provided.",
        }

    nodes = db.get_all_synthetic_nodes()
    matched = next((n for n in nodes if n["node_id"].lower() == normalized), None)
    if not matched:
        return {
            "found": False,
            "recipient_ref": recipient_ref.strip(),
            "synthetic_notice": (
                "Recipient not found in the synthetic demo graph. "
                "Absence from synthetic demo data does NOT prove a real recipient is safe."
            ),
        }

    return {
        "found": True,
        "recipient_ref": matched["node_id"],
        "label": matched["label"],
        "node_type": matched["node_type"],
        "bank_label": matched.get("bank_label"),
        "flagged_in_synthetic_demo": bool(matched.get("flagged")),
        "synthetic_tag": matched.get("synthetic_tag", "SYNTHETIC DEMO NODE"),
        "synthetic_notice": "SYNTHETIC DEMO RECORD ONLY — not live bank or NPCI data.",
    }


def compute_beneficiary_network_features(
    db: Database,
    recipient_ref: str,
    window_hours: int = 48,
) -> BeneficiaryNetworkFeatures:
    """Compute deterministic graph features for a beneficiary over the synthetic NetworkX graph."""
    clean_ref = (recipient_ref or "").strip()
    window_hours = max(1, min(int(window_hours), 720))

    graph, node_meta = build_synthetic_networkx_graph(db)
    lookup_map = {nid.lower(): nid for nid in node_meta}
    canonical_id = lookup_map.get(clean_ref.lower())

    if not canonical_id or canonical_id not in graph:
        return BeneficiaryNetworkFeatures(
            recipient_ref=clean_ref or "UNKNOWN",
            found_in_synthetic_graph=False,
            window_hours=window_hours,
            distinct_incoming_counterparties=0,
            distinct_outgoing_counterparties=0,
            transaction_velocity_per_24h=0.0,
            total_inflow_inr="0.00",
            total_outflow_inr="0.00",
            pass_through_ratio=0.0,
            shortest_path_to_flagged_node=None,
            evidence_tx_ids=[],
            nodes=[
                GraphNode(
                    id=clean_ref or "unknown-recipient",
                    label=clean_ref or "Unknown Recipient",
                    node_type="TARGET",
                    bank_label="Not in Synthetic Demo Dataset",
                    flagged=False,
                    inflow_inr="0.00",
                    outflow_inr="0.00",
                    synthetic_tag="UNSEEN HANDLE (NOT IN DEMO GRAPH)",
                )
            ],
            edges=[],
        )

    # Determine window cutoff anchored to the latest edge timestamp in the graph (or now)
    all_dts = [_parse_iso_dt(d["timestamp"]) for _, _, d in graph.edges(data=True)]
    anchor_dt = max(all_dts) if all_dts else datetime.now(timezone.utc)
    cutoff_dt = anchor_dt - timedelta(hours=window_hours)

    in_senders: Set[str] = set()
    out_targets: Set[str] = set()
    inflow_dts: List[datetime] = []
    outflow_dts: List[datetime] = []
    total_inflow = ZERO
    total_outflow = ZERO
    tx_count_in_window = 0
    evidence_tx_ids: List[str] = []
    relevant_edges: List[GraphEdge] = []

    # Incoming edges to canonical_id
    for u, v, data in graph.in_edges(canonical_id, data=True):
        edge_dt = _parse_iso_dt(data["timestamp"])
        if edge_dt >= cutoff_dt:
            in_senders.add(u)
            inflow_dts.append(edge_dt)
            total_inflow += Decimal(str(data["amount_inr"]))
            tx_count_in_window += 1
            evidence_tx_ids.append(data["tx_id"])
            relevant_edges.append(
                GraphEdge(
                    source=u,
                    target=v,
                    tx_id=data["tx_id"],
                    amount_inr=_fmt(Decimal(str(data["amount_inr"]))),
                    timestamp=data["timestamp"],
                    channel=data["channel"],
                )
            )

    # Outgoing edges from canonical_id (hop 1) and their immediate outgoing hops (hop 2)
    hop1_targets: Set[str] = set()
    for u, v, data in graph.out_edges(canonical_id, data=True):
        edge_dt = _parse_iso_dt(data["timestamp"])
        if edge_dt >= cutoff_dt:
            out_targets.add(v)
            hop1_targets.add(v)
            outflow_dts.append(edge_dt)
            total_outflow += Decimal(str(data["amount_inr"]))
            tx_count_in_window += 1
            evidence_tx_ids.append(data["tx_id"])
            relevant_edges.append(
                GraphEdge(
                    source=u,
                    target=v,
                    tx_id=data["tx_id"],
                    amount_inr=_fmt(Decimal(str(data["amount_inr"]))),
                    timestamp=data["timestamp"],
                    channel=data["channel"],
                )
            )

    for hop1 in hop1_targets:
        for u, v, data in graph.out_edges(hop1, data=True):
            if _parse_iso_dt(data["timestamp"]) >= cutoff_dt:
                evidence_tx_ids.append(data["tx_id"])
                relevant_edges.append(
                    GraphEdge(
                        source=u,
                        target=v,
                        tx_id=data["tx_id"],
                        amount_inr=_fmt(Decimal(str(data["amount_inr"]))),
                        timestamp=data["timestamp"],
                        channel=data["channel"],
                    )
                )

    velocity_24h = round((tx_count_in_window / float(window_hours)) * 24.0, 2)
    if total_inflow > ZERO:
        pass_through_ratio = round(float(total_outflow / total_inflow), 4)
    else:
        pass_through_ratio = 0.0

    # Average holding time: mean delta (hours) from each inflow to the earliest subsequent outflow
    holding_deltas: List[float] = []
    if inflow_dts and outflow_dts:
        sorted_out = sorted(outflow_dts)
        for in_dt in inflow_dts:
            next_out = next((o for o in sorted_out if o >= in_dt), None)
            if next_out is not None:
                holding_deltas.append((next_out - in_dt).total_seconds() / 3600.0)
    avg_holding_time_hours: Optional[float] = (
        round(sum(holding_deltas) / len(holding_deltas), 2) if holding_deltas else None
    )

    # Shortest directed path to any synthetically flagged node
    simple_digraph = nx.DiGraph(graph)
    flagged_nodes = [
        nid for nid, meta in node_meta.items() if bool(meta.get("flagged"))
    ]
    shortest_hops: Optional[int] = None
    if bool(node_meta[canonical_id].get("flagged")):
        shortest_hops = 0
    else:
        for f_node in flagged_nodes:
            if nx.has_path(simple_digraph, canonical_id, f_node):
                dist = nx.shortest_path_length(simple_digraph, canonical_id, f_node)
                if shortest_hops is None or dist < shortest_hops:
                    shortest_hops = int(dist)

    # Build bounded, clean visualization subgraph (limit sender fan-in to 6 for clarity while preserving metrics)
    selected_senders = sorted(in_senders)[:6]
    subgraph_node_ids: Set[str] = {canonical_id} | set(selected_senders) | hop1_targets
    for edge in relevant_edges:
        if edge.source in hop1_targets:
            subgraph_node_ids.add(edge.target)

    filtered_edges = [
        e for e in relevant_edges if e.source in subgraph_node_ids and e.target in subgraph_node_ids
    ]

    # Compute per-node inflow/outflow for graph display
    node_in_totals: Dict[str, Decimal] = {}
    node_out_totals: Dict[str, Decimal] = {}
    for u, v, data in graph.edges(data=True):
        if _parse_iso_dt(data["timestamp"]) >= cutoff_dt:
            amt = Decimal(str(data["amount_inr"]))
            node_out_totals[u] = node_out_totals.get(u, ZERO) + amt
            node_in_totals[v] = node_in_totals.get(v, ZERO) + amt

    graph_nodes: List[GraphNode] = []
    for nid in sorted(subgraph_node_ids):
        meta = node_meta.get(nid, {})
        n_type = "TARGET" if nid == canonical_id else meta.get("node_type", "ORDINARY")
        graph_nodes.append(
            GraphNode(
                id=nid,
                label=meta.get("label", nid),
                node_type=n_type,
                bank_label=meta.get("bank_label"),
                flagged=bool(meta.get("flagged", False)),
                inflow_inr=_fmt(node_in_totals.get(nid, ZERO)),
                outflow_inr=_fmt(node_out_totals.get(nid, ZERO)),
                synthetic_tag=meta.get("synthetic_tag", "SYNTHETIC DEMO NODE"),
            )
        )

    # Deduplicate evidence tx ids while preserving order
    dedup_tx_ids = list(dict.fromkeys(evidence_tx_ids))

    return BeneficiaryNetworkFeatures(
        recipient_ref=canonical_id,
        found_in_synthetic_graph=True,
        window_hours=window_hours,
        distinct_incoming_counterparties=len(in_senders),
        distinct_outgoing_counterparties=len(out_targets),
        transaction_velocity_per_24h=velocity_24h,
        total_inflow_inr=_fmt(total_inflow),
        total_outflow_inr=_fmt(total_outflow),
        pass_through_ratio=pass_through_ratio,
        avg_holding_time_hours=avg_holding_time_hours,
        shortest_path_to_flagged_node=shortest_hops,
        evidence_tx_ids=dedup_tx_ids,
        nodes=graph_nodes,
        edges=filtered_edges,
    )
