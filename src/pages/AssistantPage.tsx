import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bot } from 'lucide-react';
import { useFinSaathi } from '../context/FinSaathiContext';
import { ChatPanel } from '../components/ChatPanel';
import { SAMPLE_CHAT_MESSAGES } from '../data/demoData';
import { ApiError, sendScopedChat } from '../services/api';
import type { ChatMessage } from '../types/finsaathi';

interface LocationState {
  prefillQuestion?: string;
  statementId?: string;
  caseId?: string;
}

export const AssistantPage: React.FC = () => {
  const location = useLocation();
  const navState = (location.state as LocationState | null) || null;

  const {
    statements,
    selectedStatement,
    cases,
    samplePreviewEnabled,
    health,
    pushToast,
  } = useFinSaathi();

  const [scopeStatementId, setScopeStatementId] = useState<string | null>(
    navState?.statementId || selectedStatement?.statement_id || null
  );
  const [scopeCaseId, setScopeCaseId] = useState<string | null>(
    navState?.caseId || cases[0]?.case_id || null
  );
  const [messages, setMessages] = useState<ChatMessage[]>(
    health.status !== 'ok' && samplePreviewEnabled ? SAMPLE_CHAT_MESSAGES : []
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!scopeStatementId && selectedStatement) {
      setScopeStatementId(selectedStatement.statement_id);
    }
  }, [selectedStatement, scopeStatementId]);

  useEffect(() => {
    if (!scopeCaseId && cases.length > 0) {
      setScopeCaseId(cases[0].case_id);
    }
  }, [cases, scopeCaseId]);

  const handleSendMessage = async (question: string) => {
    if (sending) return;

    const nowLabel = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: nowLabel,
    };

    setMessages((prev) => [...prev, userMsg]);
    setSending(true);
    setError(null);

    try {
      const reply = await sendScopedChat({
        question,
        statement_id: scopeStatementId,
        case_id: scopeCaseId,
      });
      setMessages((prev) => [...prev, reply]);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to reach FastAPI /api/chat endpoint.';
      setError(msg);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: msg,
          timestamp: nowLabel,
          verification_mode: 'ERROR',
          limitations: 'Real API call failed — FinSaathi never silently replaces failed chat responses with mock replies.',
        },
      ]);
      pushToast({ tone: 'error', title: 'Chat Request Failed', message: msg });
    } finally {
      setSending(false);
    }
  };

  // Auto-submit prefilled question if navigated from TransactionTable "Ask Assistant"
  useEffect(() => {
    if (navState?.prefillQuestion) {
      handleSendMessage(navState.prefillQuestion);
      window.history.replaceState({}, document.title);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2 font-numeric text-xs text-[#4fdbc8]">
          <Bot className="h-4 w-4" />
          <span className="font-semibold">STATEMENT & CASE SCOPED COPILOT</span>
        </div>
        <h1 className="text-2xl font-bold text-[#f8fafc]">FinSaathi Evidence Assistant</h1>
        <p className="text-sm text-[#94a3b8] max-w-2xl">
          Ask questions grounded strictly in your selected statement extraction, validated Decimal reconciliation, and PaySentry case records.
        </p>
      </div>

      <ChatPanel
        messages={messages}
        statements={statements}
        cases={cases}
        selectedStatementId={scopeStatementId}
        selectedCaseId={scopeCaseId}
        onSelectStatementId={setScopeStatementId}
        onSelectCaseId={setScopeCaseId}
        onSendMessage={handleSendMessage}
        sending={sending}
        error={error}
        isSamplePreview={health.status !== 'ok' && samplePreviewEnabled}
      />
    </div>
  );
};
