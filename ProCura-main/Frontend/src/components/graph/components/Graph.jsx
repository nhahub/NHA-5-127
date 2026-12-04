import React from 'react'

import '../stylesheets/Graph.css'
import { useTranslation } from '../../../i18n'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export default function Graph({
  data,
  xKey = 'label',
  yKey1 = 'value',
  yKey2,
  yKey3,
  color1,
  color2,
  color3,
  yDomain,
  valueFormatter,
  showLegend = true,
}) {
    const { t } = useTranslation()

    return (
        <div className='graph-container'>
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey={xKey} />
                    <YAxis
                        domain={yDomain}
                        tickFormatter={valueFormatter}
                    />
                    <Tooltip
                        formatter={valueFormatter
                            ? (value) => [valueFormatter(value), t('graph.predictionScore')]
                            : undefined}
                    />
                    {showLegend && <Legend />}
                    {yKey1 && (
                        <Line
                            type="monotone"
                            dataKey={yKey1}
                            stroke={color1}
                            strokeWidth={3}
                            activeDot={{ r: 8 }}
                        />
                    )}
                    {yKey2 && (
                        <Line
                            type="monotone"
                            dataKey={yKey2}
                            stroke={color2}
                            strokeWidth={3}
                            activeDot={{ r: 8 }}
                        />
                    )}
                    {yKey3 && (
                        <Line
                            type="monotone"
                            dataKey={yKey3}
                            stroke={color3}
                            strokeWidth={3}
                            activeDot={{ r: 8 }}
                        />
                    )}
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
