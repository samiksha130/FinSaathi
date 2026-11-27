import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, GitFork, Info } from 'lucide-react';
import { formatINR } from '../utils/formatters';
import type { BeneficiaryNetworkFeatures, GraphNode } from '../types/finsaathi';

interface BeneficiaryGraphProps {
  network: BeneficiaryNetworkFeatures;
}

export const BeneficiaryGraph: React.FC<BeneficiaryGraphProps> = ({ network }) => {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(
    network.nodes.find((n) => n.node_type === 'TARGET') || network.nodes[0] || null
  );

  const senders = network.nodes.filter((n) => n.node_type === 'SENDER');
  const targets = network.nodes.filter((n) => n.node_type === 'TARGET' || n.node_type === 'ORDINARY');
  const downstream = network.nodes.filter(
    (n) => n.node_type === 'MULE_HUB' || n.node_type === 'CASH_OUT' || n.node_type === 'FLAGGED_DEMO'
  );

  return (
    <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#1e293b]">
        <div>
          <div className="flex items-center gap-2">
            <GitFork className="h-4 w-4 text-[#4fdbc8]" />
            <h3 className="text-base font-semibold text-[#f8fafc]">
              Synthetic Beneficiary Network Topology
            </h3>
          </div>
          <p className="font-numeric text-xs text-[#94a3b8] mt-0.5">
            Target Handle: {network.recipient_ref} · Window: {network.window_hours}h
          </p>
        </div>
        <span className="font-numeric text-[11px] font-semibold text-[#ffb95f] bg-[#f59e0b]/15 border border-[#f59e0b]/40 rounded px-2.5 py-1">
          SYNTHETIC DEMO GRAPH ONLY
        </span>
      </div>

      {/* Synthetic Notice */}
      <div className="rounded bg-[#060e20] border border-[#334155] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#94a3b8]">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#ffb95f]" />
        <span>{network.synthetic_notice}</span>
      </div>

      {/* Feature Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
        <div className="rounded bg-[#131b2e] border border-[#222a3d] p-3">
          <span className="block text-[11px] text-[#94a3b8]">Incoming Senders</span>
          <span className="font-numeric text-base font-bold text-[#f8fafc]">
            {network.distinct_incoming_counterparties}
          </span>
        </div>
        <div className="rounded bg-[#131b2e] border border-[#222a3d] p-3">
          <span className="block text-[11px] text-[#94a3b8]">Outgoing Targets</span>
          <span className="font-numeric text-base font-bold text-[#f8fafc]">
            {network.distinct_outgoing_counterparties}
          </span>
        </div>
        <div className="rounded bg-[#131b2e] border border-[#222a3d] p-3">
          <span className="block text-[11px] text-[#94a3b8]">Velocity / 24h</span>
          <span className="font-numeric text-base font-bold text-[#f8fafc]">
            {network.transaction_velocity_per_24h}
          </span>
        </div>
        <div className="rounded bg-[#131b2e] border border-[#222a3d] p-3">
          <span className="block text-[11px] text-[#94a3b8]">Pass-Through</span>
          <span
            className={`font-numeric text-base font-bold ${
              network.pass_through_ratio >= 0.8 ? 'text-[#ffb4ab]' : 'text-[#4fdbc8]'
            }`}
          >
            {Math.round(network.pass_through_ratio * 100)}%
          </span>
        </div>
        <div className="rounded bg-[#131b2e] border border-[#222a3d] p-3">
          <span className="block text-[11px] text-[#94a3b8]">Avg Hold Time</span>
          <span
            className={`font-numeric text-sm font-bold ${
              network.avg_holding_time_hours !== null &&
              network.avg_holding_time_hours !== undefined &&
              network.avg_holding_time_hours <= 6
                ? 'text-[#ffb4ab]'
                : 'text-[#f8fafc]'
            }`}
          >
            {network.avg_holding_time_hours === null || network.avg_holding_time_hours === undefined
              ? 'N/A'
              : network.avg_holding_time_hours < 1
              ? `${Math.max(1, Math.round(network.avg_holding_time_hours * 60))}m`
              : `${network.avg_holding_time_hours.toFixed(1)}h`}
          </span>
        </div>
        <div className="rounded bg-[#131b2e] border border-[#222a3d] p-3">
          <span className="block text-[11px] text-[#94a3b8]">Total Inflow</span>
          <span className="font-numeric text-sm font-bold text-[#f8fafc]">
            {formatINR(network.total_inflow_inr, { showDecimals: false })}
          </span>
        </div>
        <div className="rounded bg-[#131b2e] border border-[#222a3d] p-3">
          <span className="block text-[11px] text-[#94a3b8]">Hops to Flagged</span>
          <span
            className={`font-numeric text-base font-bold ${
              network.shortest_path_to_flagged_node !== null && network.shortest_path_to_flagged_node <= 2
                ? 'text-[#ffb4ab]'
                : 'text-[#4fdbc8]'
            }`}
          >
            {network.shortest_path_to_flagged_node === null
              ? 'None'
              : `${network.shortest_path_to_flagged_node} hop${network.shortest_path_to_flagged_node === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      {/* Visual Layered Topology Canvas */}
      {!network.found_in_synthetic_graph || network.nodes.length === 0 ? (
        <div className="rounded-lg bg-[#060e20] border border-[#222a3d] p-6 text-center space-y-1.5">
          <p className="text-sm font-medium text-[#dae2fd]">
            Recipient Not Present in Synthetic Demo Graph
          </p>
          <p className="text-xs text-[#94a3b8] max-w-lg mx-auto">
            No synthetic history exists for <span className="font-numeric">{network.recipient_ref}</span>. Absence from the local demo dataset is not proof of legitimacy.
          </p>
        </div>
      ) : (
        <div className="rounded-lg bg-[#060e20] border border-[#222a3d] p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            {/* Layer 1: Incoming Senders */}
            <div className="space-y-2">
              <p className="font-numeric text-[11px] text-[#64748b] uppercase">
                1. Incoming Counterparties
              </p>
              {senders.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className={`w-full text-left rounded-lg p-3 border transition-colors ${
                    selectedNode?.id === node.id
                      ? 'bg-[#171f33] border-[#4fdbc8]'
                      : 'bg-[#131b2e] border-[#222a3d] hover:border-[#475569]'
                  }`}
                >
                  <p className="font-numeric text-xs font-semibold text-[#f8fafc] truncate">{node.label}</p>
                  <p className="text-[11px] text-[#94a3b8] mt-0.5">{node.synthetic_tag}</p>
                  {node.outflow_inr && (
                    <p className="font-numeric text-[11px] text-[#4fdbc8] mt-1">
                      Sent {formatINR(node.outflow_inr, { showDecimals: false })}
                    </p>
                  )}
                </button>
              ))}
            </div>

            {/* Layer 2: Target Beneficiary */}
            <div className="space-y-2">
              <p className="font-numeric text-[11px] text-[#64748b] uppercase">
                2. Inspected Beneficiary
              </p>
              {targets.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className={`w-full text-left rounded-lg p-3.5 border transition-colors ${
                    selectedNode?.id === node.id
                      ? node.flagged
                        ? 'bg-[#ef4444]/15 border-[#ef4444]'
                        : 'bg-[#14b8a6]/15 border-[#14b8a6]'
                      : node.flagged
                      ? 'bg-[#131b2e] border-[#ef4444]/50'
                      : 'bg-[#131b2e] border-[#14b8a6]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-numeric text-[10px] font-semibold text-[#ffb95f]">
                      {node.synthetic_tag}
                    </span>
                    {node.flagged && <AlertTriangle className="h-3.5 w-3.5 text-[#ef4444]" />}
                  </div>
                  <p className="font-numeric text-xs font-bold text-[#f8fafc] break-all mt-1">
                    {node.label}
                  </p>
                  <p className="text-[11px] text-[#94a3b8] mt-0.5">{node.bank_label || 'Synthetic Bank Node'}</p>
                  <div className="mt-2 pt-2 border-t border-[#222a3d] flex justify-between font-numeric text-[11px]">
                    <span className="text-[#94a3b8]">In: {formatINR(node.inflow_inr, { showDecimals: false })}</span>
                    <span className="text-[#ffb4ab]">Out: {formatINR(node.outflow_inr, { showDecimals: false })}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Layer 3: Downstream Relays / Sinks */}
            <div className="space-y-2">
              <p className="font-numeric text-[11px] text-[#64748b] uppercase">
                3. Downstream Relay / Cash-Out
              </p>
              {downstream.length > 0 ? (
                downstream.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNode(node)}
                    className={`w-full text-left rounded-lg p-3 border transition-colors ${
                      selectedNode?.id === node.id
                        ? 'bg-[#ef4444]/15 border-[#ef4444]'
                        : 'bg-[#131b2e] border-[#ef4444]/40 hover:border-[#ef4444]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-numeric text-[10px] font-semibold text-[#ffb4ab]">
                        {node.node_type.replace('_', ' ')}
                      </span>
                      <AlertTriangle className="h-3.5 w-3.5 text-[#ef4444]" />
                    </div>
                    <p className="font-numeric text-xs font-semibold text-[#f8fafc] truncate mt-0.5">
                      {node.label}
                    </p>
                    <p className="text-[11px] text-[#94a3b8]">{node.bank_label || node.synthetic_tag}</p>
                  </button>
                ))
              ) : (
                <div className="rounded-lg bg-[#131b2e] border border-[#222a3d] p-3 text-xs text-[#94a3b8]">
                  No downstream flagged relay or rapid cash-out nodes linked in this synthetic window.
                </div>
              )}
            </div>
          </div>

          {/* Edge Ledger */}
          {network.edges.length > 0 && (
            <div className="pt-3 border-t border-[#1e293b] space-y-2">
              <p className="font-numeric text-[11px] text-[#94a3b8]">
                Synthetic Evidence Transfers ({network.edges.length})
              </p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {network.edges.map((edge) => (
                  <div
                    key={edge.tx_id}
                    className="rounded bg-[#131b2e] border border-[#222a3d] px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0 flex items-center gap-1.5 font-numeric text-[#dae2fd]">
                      <span className="text-[#4fdbc8] shrink-0">{edge.tx_id}</span>
                      <span className="truncate text-[#94a3b8]">{edge.source}</span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-[#64748b]" />
                      <span className="truncate text-[#f8fafc]">{edge.target}</span>
                    </div>
                    <span className="font-numeric font-semibold text-[#ffb95f] shrink-0">
                      {formatINR(edge.amount_inr, { showDecimals: false })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
