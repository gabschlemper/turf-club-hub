import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminFrequencyView } from './AdminFrequencyView';

const PAST = '2020-01-01T10:00:00Z';

const principals = ['p1', 'p2', 'p3', 'p4', 'p5'].map(id => ({
  id,
  event_type: 'training',
  training_type: 'principal',
  gender: 'both',
  start_datetime: PAST,
}));

const athletes = [
  { id: 'x', name: 'Xavier', gender: 'male', category: 'GF' },
  { id: 'w', name: 'Wesley', gender: 'male', category: 'GF' },
  { id: 'y', name: 'Yuri', gender: 'male', category: 'GF' },
  { id: 'z', name: 'Zeca', gender: 'male', category: 'GF' },
];

const attendances = [
  // Xavier: 5 justificadas -> 100% (F1), mas 0 pontos
  ...principals.map(p => ({ athlete_id: 'x', event_id: p.id, status: 'justified' })),
  // Wesley: 4 presentes e 1 falta -> 80% (F1), 80 pontos
  ...['p1', 'p2', 'p3', 'p4'].map(id => ({ athlete_id: 'w', event_id: id, status: 'present' })),
  { athlete_id: 'w', event_id: 'p5', status: 'absent' },
  // Yuri: 3 presentes e 2 faltas -> 60% (F2)
  ...['p1', 'p2', 'p3'].map(id => ({ athlete_id: 'y', event_id: id, status: 'present' })),
  ...['p4', 'p5'].map(id => ({ athlete_id: 'y', event_id: id, status: 'absent' })),
  // Zeca: 1 presente e 4 faltas -> 20% (F5)
  { athlete_id: 'z', event_id: 'p1', status: 'present' },
  ...['p2', 'p3', 'p4', 'p5'].map(id => ({ athlete_id: 'z', event_id: id, status: 'absent' })),
];

function listedNames() {
  return screen.getAllByText(/^(Xavier|Wesley|Yuri|Zeca)$/).map(el => el.textContent);
}

function tierButton(tier: number) {
  return screen.getByText(`F${tier}`).closest('button') as HTMLElement;
}

describe('Ordenação da lista de frequência', () => {
  it('ordena da maior para a menor frequência usando o percentual do card', () => {
    render(
      <AdminFrequencyView athletes={athletes} events={principals} attendances={attendances} />
    );
    // Xavier tem 100% (5 justificadas) mesmo com 0 pontos: ele vem antes de Wesley (80%).
    expect(listedNames()).toEqual(['Xavier', 'Wesley', 'Yuri', 'Zeca']);
  });

  it('ordena da maior para a menor frequência dentro de uma faixa filtrada', () => {
    render(
      <AdminFrequencyView athletes={athletes} events={principals} attendances={attendances} />
    );
    fireEvent.click(tierButton(1));
    expect(listedNames()).toEqual(['Xavier', 'Wesley']);
  });
});
