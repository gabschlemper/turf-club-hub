import { calculateFrequencyStats } from './frequencyUtils';

const athlete = {
  id: 'athlete-1',
  category: 'GF',
  gender: 'female',
};

function training(id: string, trainingType: 'principal' | 'extra') {
  return {
    id,
    event_type: 'training',
    training_type: trainingType,
    gender: 'both',
    start_datetime: '2020-01-01T12:00:00Z',
  };
}

function attendance(eventId: string, status: 'present' | 'absent' | 'justified') {
  return {
    event_id: eventId,
    athlete_id: athlete.id,
    status,
  };
}

describe('calculateFrequencyStats', () => {
  it('uses extra training attendance to determine the commitment tier', () => {
    const events = [
      training('principal-1', 'principal'),
      training('principal-2', 'principal'),
      training('principal-3', 'principal'),
      training('principal-4', 'principal'),
      training('extra-1', 'extra'),
      training('extra-2', 'extra'),
      training('extra-3', 'extra'),
      training('extra-4', 'extra'),
    ];
    const attendances = [
      attendance('principal-1', 'present'),
      attendance('principal-2', 'present'),
      attendance('principal-3', 'absent'),
      attendance('principal-4', 'absent'),
      attendance('extra-1', 'present'),
      attendance('extra-2', 'present'),
      attendance('extra-3', 'present'),
      attendance('extra-4', 'present'),
    ];

    const stats = calculateFrequencyStats(athlete, events, attendances);

    expect(stats.attendanceRate).toBe(75);
    expect(stats.tier.tier).toBe(1);
  });

  it('keeps an athlete in F2 when principal attendance is 60% and there are no extras', () => {
    const events = [
      training('principal-1', 'principal'),
      training('principal-2', 'principal'),
      training('principal-3', 'principal'),
      training('principal-4', 'principal'),
      training('principal-5', 'principal'),
    ];
    const attendances = [
      attendance('principal-1', 'present'),
      attendance('principal-2', 'present'),
      attendance('principal-3', 'present'),
      attendance('principal-4', 'absent'),
      attendance('principal-5', 'absent'),
    ];

    const stats = calculateFrequencyStats(athlete, events, attendances);

    expect(stats.attendanceRate).toBe(60);
    expect(stats.tier.tier).toBe(2);
  });

  it('does not count unmarked principal or extra trainings as absences', () => {
    const events = [
      training('principal-1', 'principal'),
      training('principal-2', 'principal'),
      training('extra-1', 'extra'),
    ];
    const attendances = [attendance('principal-1', 'present')];

    const stats = calculateFrequencyStats(athlete, events, attendances);

    expect(stats.attendanceRate).toBe(100);
    expect(stats.principalMissed).toBe(0);
    expect(stats.extraAttended).toBe(0);
    expect(stats.tier.tier).toBe(1);
  });
});
