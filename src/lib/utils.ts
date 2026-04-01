import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface Transaction {
  id: string;
  amount: number;
  type: 'expense' | 'income';
  category: string;
  note: string;
  createdBy: string;
  createdAt: number;
}

export interface Member {
  id: string;
  name: string;
  role: 'admin' | 'member';
}

export interface Ledger {
  id: string;
  name: string;
  members: Member[];
  transactions: Transaction[];
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

/**
 * Splitwise-style algorithm to find optimal settlement paths.
 */
export function calculateSettlements(transactions: Transaction[], members: Member[]): Settlement[] {
  const balances: Record<string, number> = {};
  members.forEach(m => balances[m.id] = 0);

  // Calculate net balance for each member
  // Assuming expenses are split equally among all members for simplicity
  // In a more complex version, we'd track who paid and who was involved.
  // For this demo: 'createdBy' paid the full amount, and it's split among all members.
  transactions.forEach(t => {
    if (t.type === 'expense') {
      const perPerson = t.amount / members.length;
      members.forEach(m => {
        balances[m.id] -= perPerson;
      });
      balances[t.createdBy] += t.amount;
    }
  });

  const debtors = members
    .map(m => ({ id: m.id, name: m.name, balance: balances[m.id] }))
    .filter(m => m.balance < -0.01)
    .sort((a, b) => a.balance - b.balance);

  const creditors = members
    .map(m => ({ id: m.id, name: m.name, balance: balances[m.id] }))
    .filter(m => m.balance > 0.01)
    .sort((a, b) => b.balance - a.balance);

  const settlements: Settlement[] = [];
  let dIdx = 0;
  let cIdx = 0;

  while (dIdx < debtors.length && cIdx < creditors.length) {
    const debtor = debtors[dIdx];
    const creditor = creditors[cIdx];
    const amount = Math.min(Math.abs(debtor.balance), creditor.balance);

    settlements.push({
      from: debtor.name,
      to: creditor.name,
      amount: Number(amount.toFixed(2))
    });

    debtor.balance += amount;
    creditor.balance -= amount;

    if (Math.abs(debtor.balance) < 0.01) dIdx++;
    if (Math.abs(creditor.balance) < 0.01) cIdx++;
  }

  return settlements;
}
