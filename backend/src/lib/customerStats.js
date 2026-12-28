// Customer figures, worked out from their tasks and payments. Cancelled tasks are not counted.
// "tasks" are task records with the totals already added (see money.js).

const sum = (list) => list.reduce((total, n) => total + n, 0);
// One decimal place, or null when there is nothing to average.
const average = (list) => (list.length ? Math.round((sum(list) / list.length) * 10) / 10 : null);

const marked = (task, key) => task.steps.find((s) => s.key === key);
const brief = (task) => ({
  jobId: String(task._id),
  taskNo: task.taskNo ?? null,
  title: task.details || task.type,
});

// Money is due only when the work is finished.
const isFinished = (task) => marked(task, 'finished').done;
const isDue = (task) => isFinished(task) && task.balanceCents > 0;

export function customerStats(tasks) {
  const live = tasks.filter((t) => t.status !== 'Cancelled');
  const paid = live.filter((t) => t.daysToPay !== null);

  const months = new Map();
  for (const t of live) {
    if (t.taskDate) months.set(t.taskDate.slice(0, 7), (months.get(t.taskDate.slice(0, 7)) ?? 0) + 1);
  }

  return {
    tasks: live.length,
    cancelled: tasks.length - live.length,
    quotationsSent: live.filter((t) => marked(t, 'quotation').done).length,
    approvals: live.filter((t) => marked(t, 'approval').done).length,
    advances: live.filter((t) => marked(t, 'advance').state === 'got').length,
    noAdvance: live.filter((t) => marked(t, 'advance').state === 'none').length,
    paidCents: sum(tasks.map((t) => t.receivedCents)),
    dueCents: sum(live.filter(isDue).map((t) => t.balanceCents)),
    // Only tasks paid in full count towards the average. Waiting ones are listed separately.
    paidTasks: paid.length,
    averageDays: average(paid.map((t) => t.daysToPay)),
    noPrice: live.filter((t) => isFinished(t) && t.priceCents === null).length,
    byMonth: [...months].sort().map(([month, count]) => ({ month, count })),
    payTimes: paid.map((t) => ({ ...brief(t), days: t.daysToPay })),
    unpaid: live
      .filter(isDue)
      .map((t) => ({ ...brief(t), days: t.waitingDays, balanceCents: t.balanceCents }))
      .sort((a, b) => (b.days ?? -1) - (a.days ?? -1)),
  };
}

export function allCustomers(customers, tasks) {
  const rows = customers.map((customer) => ({
    customerId: String(customer._id),
    name: customer.name,
    ...customerStats(tasks.filter((t) => String(t.customerId) === String(customer._id))),
  }));
  const paidDays = rows.flatMap((r) => r.payTimes.map((p) => p.days));

  return {
    customers: rows.map(({ customerId, name, tasks: count, paidTasks, averageDays, dueCents, paidCents }) => ({
      customerId,
      name,
      tasks: count,
      paidTasks,
      averageDays,
      dueCents,
      paidCents,
    })),
    dueCents: sum(rows.map((r) => r.dueCents)),
    // Every paid task counts once, whichever customer it belongs to.
    paidTasks: paidDays.length,
    averageDays: average(paidDays),
    noPrice: sum(rows.map((r) => r.noPrice)),
    unpaid: rows
      .flatMap((r) => r.unpaid.map((u) => ({ ...u, customerId: r.customerId, name: r.name })))
      .sort((a, b) => (b.days ?? -1) - (a.days ?? -1)),
  };
}
