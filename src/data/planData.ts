import explainAnalyzeExample from './explainAnalyzeExample.json'
import repeatedWorkExample from './repeatedWorkExample.json'
import rowEstimateExample from './rowEstimateExample.json'
import { translate } from '../i18n'

export interface PlanExample {
  id: string
  title: string
  source: string
  sql: string
}

export function getPlanExamples(): PlanExample[] {
  return [
    {
      id: 'selective-filter-sort-limit',
      title: translate('example.selective.title'),
      source: JSON.stringify(explainAnalyzeExample, null, 2),
      sql: `SELECT *
FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC
LIMIT 10;`,
    },
    {
      id: 'row-estimate-divergence',
      title: translate('example.estimate.title'),
      source: JSON.stringify(rowEstimateExample, null, 2),
      sql: `SELECT *
FROM order_items
WHERE status = 'pending'::text;`,
    },
    {
      id: 'repeated-inner-work',
      title: translate('example.repeated.title'),
      source: JSON.stringify(repeatedWorkExample, null, 2),
      sql: `SELECT customer.id, customer.name, totals.total_amount
FROM customers AS customer
JOIN LATERAL (
  SELECT sum(orders.amount) AS total_amount
  FROM orders
  WHERE orders.customer_id = customer.id
) AS totals ON true
WHERE customer.id <= 100;`,
    },
  ]
}
