import { connectDatabase, disconnectDatabase } from '../config/database';
import { School } from '../models/school.model';
import { User } from '../models/user.model';
import { hashPassword } from '../services/auth.service';

async function seedAuthDemo(): Promise<void> {
  await connectDatabase();

  const oakridge = await School.findOneAndUpdate(
    { code: 'oakridge-high' },
    {
      name: 'Oakridge Secondary School',
      code: 'oakridge-high',
      contactEmail: 'admin@oakridge.edu',
      country: 'United States',
      status: 'active',
      subscriptionTier: 'standard',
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
      subscriptionTier: 'enterprise',
    },
    { upsert: true, new: true }
  );

  const defaultPasswordHash = await hashPassword('ScienceLab123!');

  const demoUsers = [
    {
      email: 'platform.admin@vslab.io',
      firstName: 'Rahul',
      lastName: 'Deshmukh',
      role: 'platform_admin' as const,
      schoolId: null,
      gradeOrSubject: 'Platform Operations',
    },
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
      email: 'school.admin@riverdale.edu',
      firstName: 'Sarita',
      lastName: 'Joshi',
      role: 'school_admin' as const,
      schoolId: riverdale._id,
      gradeOrSubject: 'Dean of Science',
    },
  ];

  for (const user of demoUsers) {
    await User.findOneAndUpdate(
      { email: user.email },
      {
        ...user,
        passwordHash: defaultPasswordHash,
        status: 'active',
      },
      { upsert: true, new: true }
    );
  }

  console.info('Seeded demo schools and accounts (password: ScienceLab123!):');
  for (const u of demoUsers) {
    console.info(`  - ${u.role}: ${u.email}`);
  }

  await disconnectDatabase();
}

seedAuthDemo().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
