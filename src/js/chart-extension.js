import { Node, mergeAttributes } from '@tiptap/core';

export function validateChart(chart) {
  if (!chart || !['bar', 'line', 'pie', 'scatter'].includes(chart.type) || typeof chart.title !== 'string' || !chart.title.trim() || chart.title.length > 200 || !Array.isArray(chart.data) || chart.data.length < 1 || chart.data.length > 50) throw new Error('Invalid chart');
  for (const key of ['caption', 'source', 'xLabel', 'yLabel']) if (typeof chart[key] !== 'string' || chart[key].length > 300) throw new Error('Invalid chart');
  for (const item of chart.data) if (!item || typeof item.label !== 'string' || !item.label.trim() || item.label.length > 100 || typeof item.value !== 'number' || !Number.isFinite(item.value) || Math.abs(item.value) > 1e12 || (chart.type === 'pie' && item.value < 0)) throw new Error('Invalid chart data');
  if (chart.type === 'scatter' && chart.data.some(item => !Number.isFinite(Number(item.label)) || Math.abs(Number(item.label)) > 1e12)) throw new Error('Scatter chart requires numeric x values');
  if (chart.type === 'pie' && !chart.data.some(item => item.value > 0)) throw new Error('Pie chart needs a positive value');
  return chart;
}
export const ResearchChart = Node.create({
  name: 'researchChart', group: 'block', atom: true,
  addAttributes() { return { chart: { default: null, parseHTML: element => { try { return JSON.parse(element.getAttribute('data-chart')); } catch { return null; } }, renderHTML: () => ({}) } }; },
  parseHTML() { return [{ tag: 'figure[data-chart]' }]; },
  renderHTML({ node, HTMLAttributes }) {
    const chart = validateChart(node.attrs.chart);
    const rows = chart.data.map(item => ['tr', ['th', item.label], ['td', String(item.value)]]);
    return ['figure', mergeAttributes(HTMLAttributes, { 'data-chart': JSON.stringify(chart) }), ['figcaption', [chart.title, chart.caption, chart.source ? `Source: ${chart.source}` : ''].filter(Boolean).join(' — ')], ['table', ['thead', ['tr', ['th', chart.xLabel || 'Label'], ['th', chart.yLabel || 'Value']]], ['tbody', ...rows]]];
  },
});
