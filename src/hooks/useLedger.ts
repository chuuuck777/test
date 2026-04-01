import { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { Ledger, Transaction, Member } from '@/lib/utils';

export function useLedger(ledgerId: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const newSocket = io(window.location.origin);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsConnected(true);
      newSocket.emit('join-ledger', ledgerId);
    });

    newSocket.on('ledger-data', (data: Ledger) => {
      setLedger(data);
    });

    newSocket.on('transaction-added', (transaction: Transaction) => {
      setLedger(prev => prev ? {
        ...prev,
        transactions: [...prev.transactions, transaction]
      } : null);
    });

    newSocket.on('transaction-deleted', (id: string) => {
      setLedger(prev => prev ? {
        ...prev,
        transactions: prev.transactions.filter(t => t.id !== id)
      } : null);
    });

    newSocket.on('transaction-updated', (transaction: Transaction) => {
      setLedger(prev => prev ? {
        ...prev,
        transactions: prev.transactions.map(t => t.id === transaction.id ? transaction : t)
      } : null);
    });

    newSocket.on('member-added', (member: Member) => {
      setLedger(prev => prev ? {
        ...prev,
        members: [...prev.members, member]
      } : null);
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [ledgerId]);

  const addTransaction = useCallback((transaction: Partial<Transaction>) => {
    socket?.emit('add-transaction', { ledgerId, transaction });
  }, [socket, ledgerId]);

  const deleteTransaction = useCallback((transactionId: string) => {
    socket?.emit('delete-transaction', { ledgerId, transactionId });
  }, [socket, ledgerId]);

  const updateTransaction = useCallback((transaction: Transaction) => {
    socket?.emit('update-transaction', { ledgerId, transaction });
  }, [socket, ledgerId]);

  const addMember = useCallback((member: Member) => {
    socket?.emit('add-member', { ledgerId, member });
  }, [socket, ledgerId]);

  return {
    ledger,
    isConnected,
    addTransaction,
    deleteTransaction,
    updateTransaction,
    addMember
  };
}
