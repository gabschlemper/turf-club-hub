export type AthleteCategory = 'GF' | 'SC' | 'OE';
export type FrequencyTier = 1 | 2 | 3 | 4 | 5;

// Define types locally to avoid import issues
type Athlete = {
  id: string;
  name: string;
  email: string;
  gender: 'male' | 'female';
  category: AthleteCategory;
  birth_date: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type Event = {
  id: string;
  name: string;
  event_type: 'training' | 'championship' | 'social';
  training_type: 'principal' | 'extra' | null;
  weight: number | null;
  gender: 'male' | 'female' | 'both';
  start_datetime: string;
  end_datetime: string;
  location: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  created_by: string | null;
};

type Attendance = {
  id: string;
  event_id: string;
  athlete_id: string;
  status: 'present' | 'absent' | 'justified';
  marked_by: string | null;
  marked_at: string | null;
  created_at: string;
};

export interface CategoryInfo {
  code: AthleteCategory;
  name: string;
  description: string;
  annualGoal: number;
  goalDescription: string;
  icon: string;
}

export const CATEGORY_INFO: Record<AthleteCategory, CategoryInfo> = {
  GF: {
    code: 'GF',
    name: 'Grande Florianópolis',
    description: 'Atletas residentes na Grande Florianópolis',
    annualGoal: 52,
    goalDescription: '1 treino principal por semana (52 domingos/ano)',
    icon: '',
  },
  SC: {
    code: 'SC',
    name: 'Outras Cidades SC',
    description: 'Atletas de outras cidades de Santa Catarina',
    annualGoal: 12,
    goalDescription: '1 treino principal por mês (12 meses/ano)',
    icon: '',
  },
  OE: {
    code: 'OE',
    name: 'Outro Estado',
    description: 'Atletas de outros estados',
    annualGoal: 4,
    goalDescription: '1 treino principal por trimestre (4 trimestres/ano)',
    icon: '',
  },
};

export interface TierInfo {
  tier: FrequencyTier;
  minPercentage: number;
  maxPercentage: number;
  status: string;
  description: string;
  color: string;
  bgColor: string;
  textColor: string;
}

export const TIER_INFO: TierInfo[] = [
  { tier: 1, minPercentage: 75, maxPercentage: Infinity, status: 'Ótimo comprometimento', description: 'Excelente participação', color: 'bg-emerald-500', bgColor: 'bg-emerald-500/10', textColor: 'text-emerald-500' },
  { tier: 2, minPercentage: 60, maxPercentage: 74.99, status: 'Bom comprometimento', description: 'Boa participação', color: 'bg-green-500', bgColor: 'bg-green-500/10', textColor: 'text-green-500' },
  { tier: 3, minPercentage: 50, maxPercentage: 59.99, status: 'Comprometimento regular', description: 'Participação aceitável', color: 'bg-yellow-500', bgColor: 'bg-yellow-500/10', textColor: 'text-yellow-500' },
  { tier: 4, minPercentage: 40, maxPercentage: 49.99, status: 'Comprometimento insuficiente', description: 'Precisa melhorar', color: 'bg-orange-500', bgColor: 'bg-orange-500/10', textColor: 'text-orange-500' },
  { tier: 5, minPercentage: 0, maxPercentage: 39.99, status: 'Comprometimento crítico', description: 'Situação crítica', color: 'bg-red-500', bgColor: 'bg-red-500/10', textColor: 'text-red-500' },
];

export function getTierInfo(percentage: number): TierInfo {
  return TIER_INFO.find(t => percentage >= t.minPercentage) || TIER_INFO[TIER_INFO.length - 1];
}

export function getTierEmoji(tier: FrequencyTier): string {
  switch (tier) {
    case 1: return '✅';
    case 2: return '✅';
    case 3: return '🟡';
    case 4: return '🟠';
    case 5: return '🔴';
  }
}

export interface FrequencyStats {
  // Points
  principalPoints: number;
  extraPoints: number;
  totalPoints: number;
  
  // Counts
  principalAttended: number;
  principalMissed: number;
  principalJustified: number;
  principalAvailable: number;
  extraAttended: number;
  extraAvailable: number;
  
  // Meta
  category: AthleteCategory;
  categoryInfo: CategoryInfo;
  annualGoal: number;
  adjustedGoal: number; // Considering justified absences
  eventsBasedGoal: number; // Based on events that already happened
  
  // Frequency
  frequency: number; // Points-based frequency (can exceed 100%)
  attendanceRate: number; // Simple attendance rate (0-100%)
  tier: TierInfo;
}

export function calculateFrequencyStats(
  athlete: any,
  events: any[],
  attendances: any[]
): FrequencyStats {
  const category = (athlete.category || 'GF') as AthleteCategory;
  const categoryInfo = CATEGORY_INFO[category];
  
  // Filter training events relevant to this athlete's gender
  const relevantTrainings = events.filter(e => {
    if (e.event_type !== 'training') return false;
    if (e.gender !== 'both' && e.gender !== athlete.gender) return false;
    // Only past events
    if (new Date(e.start_datetime) > new Date()) return false;
    return true;
  });
  
  // Separate by training type
  const principalTrainings = relevantTrainings.filter(e => e.training_type === 'principal');
  const extraTrainings = relevantTrainings.filter(e => e.training_type === 'extra');
  
  // Meta baseada nos treinos principais que já aconteceram (Opção 2)
  const eventsBasedGoal = Math.max(1, principalTrainings.length);
  
  // Get athlete's attendances
  const athleteAttendances = attendances.filter(a => a.athlete_id === athlete.id);
  
  // Calculate principal stats
  // IMPORTANT: Only count as "missed" when there is an explicit attendance record
  // with status = 'absent'. Trainings without any attendance record mean the
  // admin has not marked attendance yet — they should NOT be treated as faults.
  let principalAttended = 0;
  let principalMissed = 0;
  let principalJustified = 0;
  let principalUnmarked = 0;

  principalTrainings.forEach(training => {
    const attendance = athleteAttendances.find(a => a.event_id === training.id);
    if (!attendance) {
      principalUnmarked++;
      return;
    }
    if (attendance.status === 'present') {
      principalAttended++;
    } else if (attendance.status === 'justified') {
      principalJustified++;
    } else if (attendance.status === 'absent') {
      principalMissed++;
    }
  });
  
  // Calculate extra stats
  let extraAttended = 0;
  extraTrainings.forEach(training => {
    const attendance = athleteAttendances.find(a => a.event_id === training.id);
    if (attendance?.status === 'present') {
      extraAttended++;
    }
  });
  
  // Calculate points
  const principalPoints = principalAttended * 1.0;
  const extraPoints = extraAttended * 0.25;
  const totalPoints = principalPoints + extraPoints;
  
  // Only consider trainings whose attendance was actually marked when computing
  // rates and goals — unmarked trainings are excluded from the denominator.
  const principalMarked = principalAttended + principalMissed + principalJustified;

  // Adjust goal based on marked events and justified absences
  const adjustedGoal = Math.max(1, principalMarked - principalJustified);

  // Calculate frequency
  const frequency = adjustedGoal > 0 ? (totalPoints / adjustedGoal) * 100 : 0;

  // Calculate attendance rate: base on marked principals only, extras add bonus
  // Base: (principais presentes + justificadas) / total principais marcadas
  const baseRate = principalMarked > 0
    ? ((principalAttended + principalJustified) / principalMarked) * 100
    : 0;

  // Bonus: each extra attended adds proportional bonus (up to reasonable limit)
  const extraBonus = principalMarked > 0
    ? (extraAttended / principalMarked) * 100 * 0.25 // 25% weight per extra
    : 0;
  
  // Final rate can exceed 100% with extras
  const attendanceRate = Math.round(baseRate + extraBonus);
  
  // Tier follows the same combined rate shown to users: principal attendance
  // plus the bonus from extra trainings.
  const tier = getTierInfo(attendanceRate);
  
  return {
    principalPoints,
    extraPoints,
    totalPoints,
    principalAttended,
    principalMissed,
    principalJustified,
    principalAvailable: principalTrainings.length,
    extraAttended,
    extraAvailable: extraTrainings.length,
    category,
    categoryInfo,
    annualGoal: categoryInfo.annualGoal,
    adjustedGoal,
    eventsBasedGoal,
    frequency,
    attendanceRate,
    tier,
  };
}

export function getMotivationalMessage(tier: FrequencyTier): string {
  switch (tier) {
    case 1:
      return 'Parabéns! Você é um exemplo de dedicação e comprometimento! 🏆';
    case 2:
      return 'Muito bem! Continue assim e logo estará no topo! 💪';
    case 3:
      return 'Você está no caminho certo. Um pouco mais de esforço fará diferença! 🎯';
    case 4:
      return 'Atenção: sua participação precisa melhorar. Conte conosco para ajudar! ⚠️';
    case 5:
      return 'Situação crítica. Procure a diretoria para conversar sobre sua frequência. 🚨';
  }
}
