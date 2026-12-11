import { connectDatabase, disconnectDatabase } from '../config/database';
import { Assignment } from '../models/assignment.model';
import { AuditLog } from '../models/auditLog.model';
import { ClassModel } from '../models/class.model';
import { Experiment } from '../models/experiment.model';
import { PlatformSetting } from '../models/platformSetting.model';
import { School } from '../models/school.model';
import { Submission } from '../models/submission.model';
import { User } from '../models/user.model';
import { hashPassword } from '../services/auth.service';

async function seedPlatformDemo(): Promise<void> {
  await connectDatabase();

  const oakridge = await School.findOneAndUpdate(
    { code: 'oakridge-high' },
    {
      name: 'Oakridge Secondary School',
      code: 'oakridge-high',
      contactEmail: 'admin@oakridge.edu',
      country: 'United States',
      status: 'active',
      subscriptionTier: 'enterprise',
      maxStudents: 1200,
      maxTeachers: 90,
    },
    { upsert: true, new: true }
  );

  const riverdale = await School.findOneAndUpdate(
    { code: 'riverdale-academy' },
    {
      name: 'Riverdale Science Academy',
      code: 'riverdale-academy',
      contactEmail: 'admin@riverdale.edu',
      country: 'United Kingdom',
      status: 'active',
      subscriptionTier: 'standard',
      maxStudents: 600,
      maxTeachers: 45,
    },
    { upsert: true, new: true }
  );

  await School.findOneAndUpdate(
    { code: 'horizon-stem' },
    {
      name: 'Horizon STEM Magnet',
      code: 'horizon-stem',
      contactEmail: 'principal@horizonstem.edu',
      country: 'Canada',
      status: 'pending',
      subscriptionTier: 'trial',
      maxStudents: 300,
      maxTeachers: 25,
    },
    { upsert: true, new: true }
  );

  const defaultPasswordHash = await hashPassword('ScienceLab123!');

  const platformAdmin = await User.findOneAndUpdate(
    { email: 'platform.admin@vslab.io' },
    {
      email: 'platform.admin@vslab.io',
      firstName: 'Rahul',
      lastName: 'Deshmukh',
      role: 'platform_admin',
      schoolId: null,
      gradeOrSubject: 'Platform Operations',
      passwordHash: defaultPasswordHash,
      status: 'active',
    },
    { upsert: true, new: true }
  );

  const demoSchoolUsers = [
    {
      email: 'school.admin@oakridge.edu',
      firstName: 'Priya',
      lastName: 'Nair',
      role: 'school_admin' as const,
      schoolId: oakridge._id,
      gradeOrSubject: 'Principal',
    },
    {
      email: 'teacher@oakridge.edu',
      firstName: 'Govind',
      lastName: 'Kulkarni',
      role: 'teacher' as const,
      schoolId: oakridge._id,
      gradeOrSubject: 'Physics & Chemistry',
    },
    {
      email: 'student@oakridge.edu',
      firstName: 'Ananya',
      lastName: 'Sharma',
      role: 'student' as const,
      schoolId: oakridge._id,
      gradeOrSubject: 'Grade 10',
    },
    {
      email: 'student2@oakridge.edu',
      firstName: 'Rohan',
      lastName: 'Patel',
      role: 'student' as const,
      schoolId: oakridge._id,
      gradeOrSubject: 'Grade 11',
    },
    {
      email: 'school.admin@riverdale.edu',
      firstName: 'Vikram',
      lastName: 'Mehta',
      role: 'school_admin' as const,
      schoolId: riverdale._id,
      gradeOrSubject: 'Dean of Science',
    },
    {
      email: 'teacher@riverdale.edu',
      firstName: 'Sarita',
      lastName: 'Joshi',
      role: 'teacher' as const,
      schoolId: riverdale._id,
      gradeOrSubject: 'Biology',
    },
    {
      email: 'student@riverdale.edu',
      firstName: 'Aarav',
      lastName: 'Verma',
      role: 'student' as const,
      schoolId: riverdale._id,
      gradeOrSubject: 'Grade 9',
    },
  ];

  const userMap = new Map<string, typeof platformAdmin>();
  for (const u of demoSchoolUsers) {
    const doc = await User.findOneAndUpdate(
      { email: u.email },
      { ...u, passwordHash: defaultPasswordHash, status: 'active' },
      { upsert: true, new: true }
    );
    userMap.set(u.email, doc);
  }

  const experimentsData = [
    {
      title: 'Simple Pendulum & Gravity',
      slug: 'simple-pendulum-gravity',
      subject: 'physics' as const,
      topic: 'Mechanics & Oscillations',
      gradeLevels: ['Grade 9', 'Grade 10'],
      difficulty: 'beginner' as const,
      estimatedDurationMinutes: 25,
      simulationKey: 'pendulum-gravity',
      simulationConfig: {
        visualType: 'pendulum',
        timeMode: 'continuous' as const,
        defaultParameters: {
          lengthM: 1.2,
          massKg: 1.0,
          gravity: 9.81,
          initialAngleDeg: 15,
          airDamping: false,
        },
        controls: [
          { key: 'lengthM', label: 'String Length (L)', type: 'slider' as const, unit: 'm', min: 0.4, max: 2.4, step: 0.1, defaultValue: 1.2 },
          { key: 'massKg', label: 'Bob Mass (m)', type: 'slider' as const, unit: 'kg', min: 0.5, max: 3.0, step: 0.5, defaultValue: 1.0 },
          {
            key: 'gravity',
            label: 'Gravitational Field (g)',
            type: 'select' as const,
            unit: 'm/s²',
            defaultValue: 9.81,
            options: [
              { label: 'Earth (9.81 m/s²)', value: 9.81 },
              { label: 'Moon (1.62 m/s²)', value: 1.62 },
              { label: 'Mars (3.72 m/s²)', value: 3.72 },
              { label: 'Jupiter (24.79 m/s²)', value: 24.79 },
            ],
          },
          { key: 'initialAngleDeg', label: 'Release Angle (θ₀)', type: 'slider' as const, unit: '°', min: 5, max: 45, step: 1, defaultValue: 15 },
          { key: 'airDamping', label: 'Enable Air Resistance', type: 'toggle' as const, defaultValue: false },
        ],
        outputs: [
          { key: 'measuredPeriodS', label: 'Measured Period (T)', unit: 's', precision: 3 },
          { key: 'theoreticalPeriodS', label: 'Elliptic Period (T)', unit: 's', precision: 3 },
          { key: 'oscillations', label: 'Completed Cycles', unit: '', precision: 0 },
          { key: 'totalEnergyJ', label: 'Mechanical Energy', unit: 'J', precision: 3 },
        ],
        chart: {
          title: 'Angular Displacement θ(t)',
          xKey: 'timeS',
          xLabel: 'Time (s)',
          yKey: 'angleDeg',
          yLabel: 'Angle (°)',
        },
      },
      summary: 'Measure how pendulum length and gravitational acceleration govern oscillation period.',
      description:
        'Students adjust string length, bob mass, and planetary gravity to observe periodic motion and verify T = 2π√(L/g).',
      theory:
        'For small angular displacements (θ < 15°), a simple pendulum executes simple harmonic motion with period T = 2π√(L/g). Notice that mass m cancels out of the restoring torque equation, meaning period depends only on string length L and gravitational acceleration g.',
      prerequisites: ['Basic algebra and square roots', 'Understanding of SI units (meters, seconds)'],
      learningObjectives: [
        'Measure oscillation periods across multiple string lengths',
        'Observe that period is independent of bob mass at small angles',
      ],
      safetyInstructions: ['Keep release angle under 20° for small-angle approximation'],
      procedureSteps: [
        'Select string length of 1.0 m and Earth gravity (9.81 m/s²)',
        'Release the pendulum and record 10 full swings',
        'Repeat for 0.5 m and 1.5 m lengths and plot T² vs L',
      ],
      questions: [
        {
          id: 'q1',
          prompt: 'How does doubling or quadrupling the string length affect the oscillation period T?',
          hint: 'Compare T at L = 0.5 m and L = 2.0 m.',
        },
        {
          id: 'q2',
          prompt: 'Does changing the bob mass alter the measured period? Explain why.',
        },
      ],
      status: 'published' as const,
      reviewStatus: 'approved' as const,
      reviewChecklist: {
        formulasVerified: true,
        safetyVerified: true,
        objectivesAligned: true,
      },
      publishedAt: new Date(),
    },
    {
      title: 'Acid–Base Titration & pH Curve',
      slug: 'acid-base-titration-ph',
      subject: 'chemistry' as const,
      topic: 'Acids & Bases',
      gradeLevels: ['Grade 10', 'Grade 11'],
      difficulty: 'intermediate' as const,
      estimatedDurationMinutes: 35,
      simulationKey: 'acid-base-titration',
      simulationConfig: {
        visualType: 'titration',
        timeMode: 'step' as const,
        defaultParameters: {
          acidMolarity: 0.1,
          indicator: 'phenolphthalein',
          stirrerOn: true,
        },
        controls: [
          {
            key: 'acidMolarity',
            label: 'Unknown HCl Sample',
            type: 'select' as const,
            unit: 'M',
            defaultValue: 0.1,
            options: [
              { label: 'Sample A (0.08 M HCl)', value: 0.08 },
              { label: 'Sample B (0.10 M HCl)', value: 0.1 },
              { label: 'Sample C (0.12 M HCl)', value: 0.12 },
            ],
          },
          {
            key: 'indicator',
            label: 'Acid–Base Indicator',
            type: 'select' as const,
            defaultValue: 'phenolphthalein',
            options: [
              { label: 'Phenolphthalein (pH 8.2–10.0)', value: 'phenolphthalein' },
              { label: 'Bromothymol Blue (pH 6.0–7.6)', value: 'bromothymol_blue' },
              { label: 'Methyl Orange (pH 3.1–4.4)', value: 'methyl_orange' },
            ],
          },
          { key: 'stirrerOn', label: 'Magnetic Stirrer', type: 'toggle' as const, defaultValue: true },
          { key: 'drop_01', label: '+0.1 mL Drop', type: 'button' as const, actionKey: 'dispense', actionPayload: { volumeMl: 0.1 } },
          { key: 'drop_05', label: '+0.5 mL NaOH', type: 'button' as const, actionKey: 'dispense', actionPayload: { volumeMl: 0.5 } },
          { key: 'drop_10', label: '+1.0 mL NaOH', type: 'button' as const, actionKey: 'dispense', actionPayload: { volumeMl: 1.0 } },
          { key: 'drop_50', label: '+5.0 mL NaOH', type: 'button' as const, actionKey: 'dispense', actionPayload: { volumeMl: 5.0 } },
        ],
        outputs: [
          { key: 'addedVolumeMl', label: 'NaOH Added', unit: 'mL', precision: 1 },
          { key: 'pH', label: 'Solution pH', unit: '', precision: 2 },
          { key: 'indicatorLabel', label: 'Indicator Appearance', unit: '' },
          { key: 'equivalenceStatus', label: 'Equivalence Status', unit: '' },
        ],
        chart: {
          title: 'pH Titration Curve (pH vs Volume NaOH)',
          xKey: 'addedVolumeMl',
          xLabel: 'Volume NaOH (mL)',
          yKey: 'pH',
          yLabel: 'pH',
        },
      },
      summary: 'Determine unknown acid concentration by titrating with standardized NaOH.',
      description:
        'Dispense titrant drop-by-drop from a virtual burette while tracking phenolphthalein indicator color and live pH curve inflection.',
      theory:
        'In a strong acid–strong base neutralization (HCl + NaOH → NaCl + H₂O), the equivalence point occurs at pH 7.0 when moles of H⁺ equal moles of OH⁻ (C₁V₁ = C₂V₂). Phenolphthalein shifts from colorless to faint pink between pH 8.2 and 10.0, providing a sharp visual endpoint near equivalence.',
      prerequisites: ['Molarity calculations (M = mol/L)', 'Stoichiometric mole ratios'],
      learningObjectives: [
        'Identify the equivalence point on a strong acid–strong base titration curve',
        'Calculate unknown molarity using C₁V₁ = C₂V₂',
      ],
      safetyInstructions: [
        'Wear virtual splash goggles and lab coat',
        'Rinse burette tip before recording initial meniscus volume',
      ],
      procedureSteps: [
        'Pipette 25.0 mL of unknown HCl into Erlenmeyer flask',
        'Add 2 drops of phenolphthalein indicator',
        'Slowly dispense 0.10 M NaOH until persistent faint pink endpoint',
      ],
      questions: [
        {
          id: 'q1',
          prompt: 'At what added NaOH volume did the pH spike steeply through the equivalence point?',
          hint: 'Watch the pH curve inflection around pH 7.',
        },
        {
          id: 'q2',
          prompt: 'Calculate the molarity of your unknown HCl sample using C₁V₁ = C₂V₂.',
        },
      ],
      status: 'published' as const,
      reviewStatus: 'approved' as const,
      reviewChecklist: {
        formulasVerified: true,
        safetyVerified: true,
        objectivesAligned: true,
      },
      publishedAt: new Date(),
    },
    {
      title: 'Catalase Enzyme Kinetics',
      slug: 'catalase-enzyme-kinetics',
      subject: 'biology' as const,
      topic: 'Enzymology',
      gradeLevels: ['Grade 10', 'Grade 12'],
      difficulty: 'intermediate' as const,
      estimatedDurationMinutes: 30,
      simulationKey: 'enzyme-kinetics',
      simulationConfig: {
        visualType: 'enzyme',
        timeMode: 'continuous' as const,
        defaultParameters: {
          temperatureC: 37,
          pH: 7.0,
          substrateMm: 30,
          heatShocked: false,
        },
        controls: [
          { key: 'temperatureC', label: 'Bath Temperature', type: 'slider' as const, unit: '°C', min: 5, max: 75, step: 1, defaultValue: 37 },
          { key: 'pH', label: 'Buffer pH', type: 'slider' as const, unit: '', min: 2.0, max: 12.0, step: 0.5, defaultValue: 7.0 },
          { key: 'substrateMm', label: 'H₂O₂ Concentration', type: 'slider' as const, unit: 'mM', min: 2, max: 80, step: 2, defaultValue: 30 },
          { key: 'heatShocked', label: 'Boiled / Heat-Shocked Enzyme', type: 'toggle' as const, defaultValue: false },
        ],
        outputs: [
          { key: 'oxygenRateMlPerMin', label: 'O₂ Evolution Rate', unit: 'mL/min', precision: 2 },
          { key: 'totalOxygenMl', label: 'Total O₂ Collected', unit: 'mL', precision: 2 },
          { key: 'nativeFractionPct', label: 'Native Folded Enzyme', unit: '%', precision: 1 },
          { key: 'enzymeState', label: 'Enzyme State', unit: '' },
        ],
        chart: {
          title: 'Cumulative O₂ Evolved Over Time',
          xKey: 'timeS',
          xLabel: 'Time (s)',
          yKey: 'totalOxygenMl',
          yLabel: 'O₂ (mL)',
        },
      },
      summary: 'Investigate how temperature, pH, and substrate concentration affect enzyme reaction rate.',
      description:
        'Vary temperature and pH in a hydrogen peroxide + catalase vessel to measure oxygen evolution rate and observe enzyme denaturation.',
      theory:
        'Catalase accelerates the decomposition of hydrogen peroxide (2 H₂O₂ → 2 H₂O + O₂). As temperature rises toward the optimum (~37°C), molecular kinetic energy increases successful enzyme–substrate collisions. Beyond ~50°C or at extreme pH values, hydrogen bonds in the tertiary structure break, denaturing the active site.',
      prerequisites: ['Enzyme active-site lock-and-key model', 'pH scale basics'],
      learningObjectives: [
        'Identify optimal temperature and pH for catalase activity',
        'Explain thermal denaturation using collision theory',
      ],
      safetyInstructions: ['Handle hydrogen peroxide stock solutions carefully'],
      procedureSteps: [
        'Set pH to 7.0 and substrate concentration to 3%',
        'Measure oxygen evolution rate across 10°C–70°C',
        'Repeat across pH 3 to pH 11',
      ],
      questions: [
        {
          id: 'q1',
          prompt: 'At what temperature and pH did catalase achieve its maximum reaction rate?',
        },
        {
          id: 'q2',
          prompt: 'Why did oxygen production drop sharply above 55°C?',
          hint: 'Think about the 3D tertiary structure of the protein.',
        },
      ],
      status: 'published' as const,
      reviewStatus: 'approved' as const,
      reviewChecklist: {
        formulasVerified: true,
        safetyVerified: true,
        objectivesAligned: true,
      },
      publishedAt: new Date(),
    },
    {
      title: "Ohm's Law & Series/Parallel Circuits",
      slug: 'ohms-law-circuits',
      subject: 'physics' as const,
      topic: 'Electricity & Circuits',
      gradeLevels: ['Grade 9', 'Grade 10'],
      difficulty: 'beginner' as const,
      estimatedDurationMinutes: 30,
      simulationKey: 'ohms-law-circuit',
      simulationConfig: {
        visualType: 'circuit',
        timeMode: 'step' as const,
        defaultParameters: {
          circuitMode: 'series',
          voltageV: 12,
          r1Ohm: 10,
          r2Ohm: 20,
          switchClosed: true,
        },
        controls: [
          {
            key: 'circuitMode',
            label: 'Circuit Topology',
            type: 'select' as const,
            defaultValue: 'series',
            options: [
              { label: 'Series Resistors (R₁ + R₂)', value: 'series' },
              { label: 'Parallel Resistors (R₁ ∥ R₂)', value: 'parallel' },
            ],
          },
          { key: 'voltageV', label: 'DC Source Voltage (V)', type: 'slider' as const, unit: 'V', min: 1, max: 24, step: 1, defaultValue: 12 },
          { key: 'r1Ohm', label: 'Resistor R₁', type: 'slider' as const, unit: 'Ω', min: 5, max: 100, step: 5, defaultValue: 10 },
          { key: 'r2Ohm', label: 'Resistor R₂', type: 'slider' as const, unit: 'Ω', min: 5, max: 100, step: 5, defaultValue: 20 },
          { key: 'switchClosed', label: 'Circuit Switch Closed', type: 'toggle' as const, defaultValue: true },
        ],
        outputs: [
          { key: 'equivalentResistanceOhm', label: 'Equivalent Resistance', unit: 'Ω', precision: 2 },
          { key: 'totalCurrentA', label: 'Total Current (I)', unit: 'A', precision: 3 },
          { key: 'powerW', label: 'Total Power (P = VI)', unit: 'W', precision: 2 },
          { key: 'v1DropV', label: 'Voltage Drop V₁', unit: 'V', precision: 2 },
        ],
        chart: {
          title: 'Circuit I–V Characteristic Curve',
          xKey: 'voltageV',
          xLabel: 'Voltage (V)',
          yKey: 'totalCurrentA',
          yLabel: 'Current (A)',
        },
      },
      summary: 'Construct virtual DC circuits to verify V = IR across series and parallel resistors.',
      description:
        'Adjust source voltage and resistor values while observing ammeter and voltmeter readings in real time.',
      theory:
        'Ohm’s Law states that current through an ohmic conductor is proportional to potential difference (V = IR). In series, R_eq = R₁ + R₂ and current is shared equally; in parallel, 1/R_eq = 1/R₁ + 1/R₂ and branch voltages remain equal.',
      prerequisites: ['Basic arithmetic and reciprocals'],
      learningObjectives: ['Plot voltage vs current to compute resistance', 'Compare series and parallel equivalent resistance'],
      safetyInstructions: ['Do not short-circuit the DC voltage source'],
      procedureSteps: ['Connect 10Ω and 20Ω resistors in series', 'Sweep voltage from 2V to 12V and record current', 'Switch to parallel topology and compare total current'],
      questions: [{ id: 'q1', prompt: 'Why is total current higher when resistors are connected in parallel rather than series?' }],
      status: 'published' as const,
      reviewStatus: 'approved' as const,
      reviewChecklist: {
        formulasVerified: true,
        safetyVerified: true,
        objectivesAligned: true,
      },
      publishedAt: new Date(),
    },
    {
      title: "Snell's Law & Optical Refraction",
      slug: 'snells-law-refraction',
      subject: 'physics' as const,
      topic: 'Optics',
      gradeLevels: ['Grade 10', 'Grade 11'],
      difficulty: 'intermediate' as const,
      estimatedDurationMinutes: 25,
      simulationKey: 'optics-refraction',
      summary: 'Draft optics module awaiting subject-matter review.',
      description: 'Explore refraction angles between air, water, and crown glass interfaces.',
      learningObjectives: ['Verify n₁ sin θ₁ = n₂ sin θ₂'],
      safetyInstructions: ['Avoid direct eye exposure to virtual laser beam'],
      procedureSteps: ['Set incident angle to 30 degrees'],
      status: 'draft' as const,
      reviewStatus: 'pending_review' as const,
    },
  ];

  const expDocs = [];
  for (const exp of experimentsData) {
    const doc = await Experiment.findOneAndUpdate(
      { slug: exp.slug },
      {
        ...exp,
        createdBy: platformAdmin._id,
        updatedBy: platformAdmin._id,
      },
      { upsert: true, new: true }
    );
    expDocs.push(doc);
  }

  await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global', updatedBy: platformAdmin._id } },
    { upsert: true, new: true }
  );

  const ananya = userMap.get('student@oakridge.edu')!;
  const rohan = userMap.get('student2@oakridge.edu')!;
  const govind = userMap.get('teacher@oakridge.edu')!;
  const aarav = userMap.get('student@riverdale.edu')!;
  const sarita = userMap.get('teacher@riverdale.edu')!;

  const oakridgePhysics = await ClassModel.findOneAndUpdate(
    { schoolId: oakridge._id, code: 'PHY-10A' },
    {
      schoolId: oakridge._id,
      name: 'Grade 10 Physics - Section A',
      code: 'PHY-10A',
      subject: 'physics',
      gradeLevel: 'Grade 10',
      academicYear: '2026-2027',
      teacherIds: [govind._id],
      studentIds: [ananya._id, rohan._id],
    },
    { upsert: true, new: true }
  );

  const oakridgeChem = await ClassModel.findOneAndUpdate(
    { schoolId: oakridge._id, code: 'CHM-11B' },
    {
      schoolId: oakridge._id,
      name: 'Grade 11 Chemistry - Section B',
      code: 'CHM-11B',
      subject: 'chemistry',
      gradeLevel: 'Grade 11',
      academicYear: '2026-2027',
      teacherIds: [govind._id],
      studentIds: [ananya._id, rohan._id],
    },
    { upsert: true, new: true }
  );

  const riverdaleBio = await ClassModel.findOneAndUpdate(
    { schoolId: riverdale._id, code: 'BIO-09A' },
    {
      schoolId: riverdale._id,
      name: 'Grade 9 Biology - Section A',
      code: 'BIO-09A',
      subject: 'biology',
      gradeLevel: 'Grade 9',
      academicYear: '2026-2027',
      teacherIds: [sarita._id],
      studentIds: [aarav._id],
    },
    { upsert: true, new: true }
  );

  let assignmentDocs = await Assignment.find();
  if (assignmentDocs.length === 0) {
    assignmentDocs = await Assignment.create([
      {
        schoolId: oakridge._id,
        classId: oakridgePhysics._id,
        experimentId: expDocs[0]._id,
        teacherId: govind._id,
        title: 'Pendulum Period & Gravity Investigation',
        instructions: 'Record at least 3 string lengths and compute g.',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      {
        schoolId: oakridge._id,
        classId: oakridgeChem._id,
        experimentId: expDocs[1]._id,
        teacherId: govind._id,
        title: 'Standardizing HCl via NaOH Titration',
        instructions: 'Stop at the first persistent faint pink endpoint.',
        dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        schoolId: riverdale._id,
        classId: riverdaleBio._id,
        experimentId: expDocs[2]._id,
        teacherId: sarita._id,
        title: 'Catalase Thermal Denaturation Lab',
        instructions: 'Measure oxygen rate across 10°C to 70°C.',
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      },
    ]);
  }

  // Seed sample lab activity submissions if none exist yet
  const existingSubmissions = await Submission.countDocuments();
  if (existingSubmissions === 0) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    await Submission.create([
      {
        schoolId: oakridge._id,
        classId: oakridgePhysics._id,
        assignmentId: assignmentDocs[0]?._id ?? null,
        studentId: ananya._id,
        experimentId: expDocs[0]._id,
        subject: 'physics',
        status: 'graded',
        durationMinutes: 26,
        score: 94,
        observations: [
          { timestamp: '00:04:12', note: 'Period doubled when length quadrupled from 0.5m to 2.0m', metric: 'T = 2.84s' },
        ],
        answers: [
          { question: 'Does bob mass affect oscillation period?', answer: 'No, period remained constant when mass changed from 0.5kg to 2.0kg.' },
        ],
        conclusion: 'Experimental results confirm T = 2π√(L/g) within 1.5% error.',
        teacherFeedback: 'Clear measurements and accurate error analysis.',
        reviewedBy: govind._id,
        reviewedAt: new Date(now - 5 * dayMs),
        submittedAt: new Date(now - 6 * dayMs),
        completedAt: new Date(now - 6 * dayMs),
        createdAt: new Date(now - 6 * dayMs),
      },
      {
        schoolId: oakridge._id,
        classId: oakridgeChem._id,
        assignmentId: assignmentDocs[1]?._id ?? null,
        studentId: rohan._id,
        experimentId: expDocs[1]._id,
        subject: 'chemistry',
        status: 'submitted',
        durationMinutes: 34,
        observations: [
          { timestamp: '00:12:05', note: 'Faint pink endpoint persisted after 24.8 mL of 0.10 M NaOH', metric: 'pH = 8.4' },
        ],
        answers: [
          { question: 'Calculated molarity of unknown HCl?', answer: '0.0992 M HCl based on 24.8 mL equivalence volume.' },
        ],
        conclusion: 'Endpoint matched phenolphthalein transition near pH 8.2.',
        submittedAt: new Date(now - 1 * dayMs),
        completedAt: new Date(now - 1 * dayMs),
        createdAt: new Date(now - 2 * dayMs),
      },
      {
        schoolId: oakridge._id,
        classId: oakridgeChem._id,
        assignmentId: assignmentDocs[1]?._id ?? null,
        studentId: ananya._id,
        experimentId: expDocs[1]._id,
        subject: 'chemistry',
        status: 'in_progress',
        durationMinutes: 14,
        observations: [
          { timestamp: '00:05:30', note: 'Initial burette reading recorded at 0.00 mL' },
        ],
        createdAt: new Date(now - 1 * dayMs),
      },
      {
        schoolId: riverdale._id,
        classId: riverdaleBio._id,
        studentId: aarav._id,
        experimentId: expDocs[0]._id,
        subject: 'physics',
        status: 'completed',
        durationMinutes: 22,
        score: 91,
        completedAt: new Date(now - 2 * dayMs),
        createdAt: new Date(now - 2 * dayMs),
      },
      {
        schoolId: riverdale._id,
        classId: riverdaleBio._id,
        assignmentId: assignmentDocs[2]?._id ?? null,
        studentId: aarav._id,
        experimentId: expDocs[2]._id,
        subject: 'biology',
        status: 'completed',
        durationMinutes: 29,
        score: 86,
        completedAt: new Date(now),
        createdAt: new Date(now),
      },
    ]);
  }

  const existingLogs = await AuditLog.countDocuments();
  if (existingLogs === 0) {
    await AuditLog.create([
      {
        actorId: platformAdmin._id,
        actorEmail: platformAdmin.email,
        actorRole: 'platform_admin',
        schoolId: oakridge._id,
        action: 'SCHOOL_APPROVED',
        targetType: 'school',
        targetId: oakridge._id.toString(),
        summary: 'Approved Oakridge Secondary School account',
      },
      {
        actorId: platformAdmin._id,
        actorEmail: platformAdmin.email,
        actorRole: 'platform_admin',
        action: 'EXPERIMENT_PUBLISHED',
        targetType: 'experiment',
        targetId: expDocs[0]._id.toString(),
        summary: 'Published Physics experiment "Simple Pendulum & Gravity"',
      },
    ]);
  }

  console.info('Seeded full Platform Admin demo dataset (password: ScienceLab123!).');
  await disconnectDatabase();
}

seedPlatformDemo().catch(async (err) => {
  console.error('Platform demo seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
