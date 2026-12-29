import { enhance, setProgress } from '../dist/b5-ui.js';
import {
  createHistoryChart, createLicense, createRoadmap, initTargetChoosers, matchingPoints, matchingSeries
} from '../dist/dashboard.js';

const byId = id => document.getElementById(id);
const header = document.querySelector('header');
const parts = await (await fetch('../dist/dashboard-fragments.json')).json();
header.querySelector('nav').insertAdjacentHTML('beforebegin', parts['license-chip']);
header.insertAdjacentHTML('afterend', parts['license-card']);
byId('phases').insertAdjacentHTML('beforebegin', parts.circuit);
enhance(document.body);

const chip = byId('licenseChip');
const license = createLicense({ chip, card: byId('licenseCard'), header, summary: byId('origin') });
const ranks = [
  ['L', "Learner's permit", 12], ['D', 'D-class license', 28], ['C', 'C-class license', 46],
  ['B', 'B-class license', 64], ['A', 'A-class license', 92], ['B5', 'Burnout license', 97], ['Elite', 'Elite license', 100]
];
const chooser = document.querySelector('.target-chooser');
initTargetChoosers([chooser], header);
function preview(index) {
  const [badge, title, percent] = ranks[index];
  const next = [20, 40, 60, 80, 95, 100][index];
  license.update({
    badge, title, value: percent + '%', number: 'No. 0123456789',
    next: next ? ranks[index + 1][1] + ' at ' + next + '%' : 'Every catalogued code byte matches.',
    gap: next ? (next - percent) + '%' : '',
    remaining: next ? ((next - percent) * 1000).toLocaleString('en-US') + ' bytes to go' : ''
  });
  byId('licenseHolder').textContent = 'Sample build · Xbox 360';
  for (const [i, id] of ['meterMatch', 'meterFuncs', 'meterBuild'].entries()) {
    const value = Math.min(100, percent + i * 6);
    setProgress(byId(id), value);
    byId(id).querySelector('[data-b5-progress-label]').textContent = value + '%';
  }
}
ranks.forEach(([, title], i) => {
  const link = document.createElement('a');
  link.href = '#licenseCard';
  link.textContent = title;
  link.addEventListener('click', event => {
    event.preventDefault();
    preview(i);
    chip.focus();
    byId('licenseCard').showPopover();
  });
  chooser.querySelector('nav').append(link);
});
preview(4);

const points = matchingPoints([8, 24, 28, 28, 42, 48, 58, 60, 64, 65, 72, 81, 85, 90].map((exact, i) => ({
  generated_at: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
  bytes: 80000, exact_bytes: exact * 800, image_bytes: 100000, matched_bytes: exact * 800 + 20000,
  functions: 100, exact, sdk: 20, unnamed: 0, nonmatching: Math.floor((100 - exact) / 2)
})));
const chart = createHistoryChart({
  prefix: 'sample', storageKey: 'b5.gallery.history', series: matchingSeries('all'),
  defaults: ['exact_bytes', 'exact', 'compiled'], inspector: byId('inspect'), output: byId('stamp')
});
chart.update(points);
byId('scope').addEventListener('click', event => {
  const own = event.currentTarget.getAttribute('aria-checked') !== 'true';
  event.currentTarget.setAttribute('aria-checked', String(own));
  chart.update(points, matchingSeries(own ? 'game' : 'all'));
});

const phases = [
  ['engine', 'Reconstruction', 'Match the first build', 'Check the remaining functions'],
  ['platforms', 'Cross-platform builds', 'Compare console builds', 'Verify the PC release'],
  ['pc', 'Modernization', 'Update the renderer', 'Test hardware support', 'Tune performance'],
  ['expansion', 'Expansions', 'Recover extra events', 'Restore the challenge list'],
  ['history', 'Preservation', 'Compare the early builds', 'Document changes'],
  ['finish', 'Final build', 'Combine the selected features', 'Run the final checks']
];
phases.forEach(([icon, title, ...tasks], i) => {
  const index = i + 1;
  byId('routeStop' + index).title = title;
  byId('phases').insertAdjacentHTML('beforeend', `
    <details id="phase-${index}" class="phase${i ? '' : ' active'}" ${i ? '' : 'open'}>
      <summary>
        <svg class="phase-emblem" aria-hidden="true"><use href="../dist/assets/motorsport.svg#${icon}"></use></svg>
        <span class="phase-caption"><small>Phase 0${index} <b>${i ? 'Planned' : 'Active'}</b></small>${title}</span>
      </summary>
      <ul>${tasks.map((task, j) => `<li id="checkpoint-${index}-${j + 1}" tabindex="-1">${task}</li>`).join('')}</ul>
    </details>`);
});
createRoadmap(byId('roadmap'));
