'use client'
import { PieChart, Pie, Cell } from 'recharts'

interface Props {
  high: number
  warning: number
  ok: number
}

const ALL_DATA = [
  { name: 'Высокий',    key: 'high',    color: '#EF4444' },
  { name: 'Внимание',   key: 'warning', color: '#F59E0B' },
  { name: 'ОК',         key: 'ok',      color: '#22C55E' },
] as const

export default function RiskChart({ high, warning, ok }: Props) {
  const values = { high, warning, ok }

  const data = ALL_DATA
    .map(d => ({ ...d, value: values[d.key] }))
    .filter(d => d.value > 0)

  const legendItems = [
    { color: '#EF4444', label: `${high} высоких` },
    { color: '#F59E0B', label: `${warning} предупреждения` },
    { color: '#22C55E', label: `${ok} ок` },
  ]

  return (
    <div
      className="flex flex-col items-center py-6 px-4"
      style={{
        background: 'var(--color-card)',
        borderRadius: 0,
      }}
    >
      <span
        className="font-mono text-gray-500 mb-3 tracking-wider"
        style={{ fontSize: '0.6875rem', textTransform: 'uppercase' }}
      >
        Распределение рисков
      </span>

      <PieChart width={140} height={140}>
        <Pie
          data={data}
          cx={65}
          cy={65}
          outerRadius={70}
          innerRadius={45}
          dataKey="value"
          strokeWidth={0}
          isAnimationActive={true}
          animationBegin={200}
          animationDuration={700}
          animationEasing="ease-out"
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
        </Pie>
      </PieChart>

      <div className="flex flex-col gap-1.5 mt-3">
        {legendItems.map(item => (
          <div key={item.color} className="flex items-center gap-1.5">
            <div
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: item.color }}
            />
            <span className="text-xs text-gray-400">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
