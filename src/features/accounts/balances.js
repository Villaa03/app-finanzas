// Saldo = saldo_inicial + ingresos - gastos - transferencias salientes + entrantes.
export function computeBalances(accounts = [], transactions = []) {
  const balances = new Map(accounts.map((account) => [account.id, account.saldo_inicial ?? 0]))

  const add = (accountId, amount) => {
    if (!accountId || !balances.has(accountId)) return
    balances.set(accountId, (balances.get(accountId) ?? 0) + amount)
  }

  for (const transaction of transactions) {
    if (transaction.tipo === 'ingreso') add(transaction.account_id, transaction.monto)
    else if (transaction.tipo === 'gasto') add(transaction.account_id, -transaction.monto)
    else if (transaction.tipo === 'transferencia') {
      add(transaction.account_id, -transaction.monto)
      add(transaction.cuenta_destino_id, transaction.monto)
    }
  }

  return balances
}
