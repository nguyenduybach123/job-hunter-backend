import { PrismaClient } from '@prisma/client';
import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();
const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// Mock job data for seeding
const mockJobs = [
  {
    title: 'Senior Frontend Developer',
    company: 'TechViet Solutions',
    location: 'Ho Chi Minh City, Vietnam',
    salary: '$2,000 - $3,500/month',
    requirements: 'React, TypeScript, Next.js, 3+ years experience, CSS/TailwindCSS, REST API integration, Git',
    description: 'We are looking for a Senior Frontend Developer to join our growing team. You will build modern web applications using React and TypeScript.',
    contactEmail: 'hr@techviet.com',
  },
  {
    title: 'Backend Engineer (Node.js)',
    company: 'FPT Software',
    location: 'Hanoi, Vietnam',
    salary: '$1,800 - $3,000/month',
    requirements: 'Node.js, NestJS, PostgreSQL, Docker, AWS, REST API design, microservices architecture',
    description: 'Join FPT Software as a Backend Engineer working on enterprise-scale applications using Node.js and cloud services.',
    contactEmail: 'careers@fpt.com',
  },
  {
    title: 'Full Stack Developer',
    company: 'Grab Vietnam',
    location: 'Ho Chi Minh City, Vietnam (Hybrid)',
    salary: '$2,500 - $4,000/month',
    requirements: 'React, Node.js, TypeScript, MongoDB, PostgreSQL, GraphQL, CI/CD, Kubernetes',
    description: 'Grab is hiring Full Stack Developers to work on our super app platform serving millions of users across Southeast Asia.',
    contactEmail: 'tech-hiring@grab.com',
  },
  {
    title: 'AI/ML Engineer',
    company: 'VinAI Research',
    location: 'Hanoi, Vietnam',
    salary: '$3,000 - $5,000/month',
    requirements: 'Python, TensorFlow/PyTorch, NLP, Computer Vision, Machine Learning, Deep Learning, research experience',
    description: 'VinAI Research seeks AI/ML Engineers to work on cutting-edge machine learning research and applications.',
    contactEmail: 'recruit@vinai.io',
  },
  {
    title: 'DevOps Engineer',
    company: 'Tiki Corporation',
    location: 'Ho Chi Minh City, Vietnam',
    salary: '$2,000 - $3,500/month',
    requirements: 'Docker, Kubernetes, AWS/GCP, Terraform, CI/CD pipelines, Linux, monitoring tools, scripting',
    description: 'Tiki is looking for a DevOps Engineer to maintain and improve our cloud infrastructure serving millions of e-commerce customers.',
    contactEmail: 'devops-hiring@tiki.vn',
  },
  {
    title: 'Mobile Developer (React Native)',
    company: 'MoMo Wallet',
    location: 'Ho Chi Minh City, Vietnam',
    salary: '$2,200 - $3,800/month',
    requirements: 'React Native, TypeScript, iOS/Android, mobile CI/CD, REST APIs, state management, unit testing',
    description: 'MoMo is expanding our mobile team. Work on Vietnam leading e-wallet app used by 30+ million users.',
    contactEmail: 'mobile-team@momo.vn',
  },
  {
    title: 'Data Engineer',
    company: 'Shopee Vietnam',
    location: 'Ho Chi Minh City, Vietnam',
    salary: '$2,500 - $4,500/month',
    requirements: 'Python, SQL, Apache Spark, Airflow, data warehousing, ETL pipelines, BigQuery/Redshift',
    description: 'Shopee needs Data Engineers to build scalable data pipelines processing petabytes of e-commerce data.',
    contactEmail: 'data-careers@shopee.com',
  },
  {
    title: 'Junior Software Developer',
    company: 'KMS Technology',
    location: 'Da Nang, Vietnam',
    salary: '$800 - $1,500/month',
    requirements: 'Java or JavaScript, basic OOP, SQL, Git, willingness to learn, fresh graduate welcome',
    description: 'KMS Technology is hiring Junior Developers. Great learning environment with mentorship program for fresh graduates.',
    contactEmail: 'fresher@kms-technology.com',
  },
  {
    title: 'Product Manager - Tech',
    company: 'VNG Corporation',
    location: 'Ho Chi Minh City, Vietnam',
    salary: '$2,500 - $4,000/month',
    requirements: 'Product management, Agile/Scrum, data-driven decision making, technical background, user research',
    description: 'VNG is looking for a Product Manager to drive product strategy for our gaming and communication platforms.',
    contactEmail: 'pm-hiring@vng.com.vn',
  },
  {
    title: 'QA Automation Engineer',
    company: 'Axon Active Vietnam',
    location: 'Ho Chi Minh City, Vietnam',
    salary: '$1,500 - $2,800/month',
    requirements: 'Selenium, Cypress, JavaScript/TypeScript, API testing, test automation frameworks, CI/CD integration',
    description: 'Axon Active seeks QA Automation Engineers to build comprehensive test suites for Swiss enterprise clients.',
    contactEmail: 'qa-team@axonactive.com',
  },
  {
    title: 'Blockchain Developer',
    company: 'Sky Mavis',
    location: 'Ho Chi Minh City, Vietnam (Remote OK)',
    salary: '$3,000 - $6,000/month',
    requirements: 'Solidity, Web3.js, Ethereum/EVM, smart contract development, DeFi protocols, React',
    description: 'Sky Mavis (creators of Axie Infinity) is hiring Blockchain Developers to build the future of Web3 gaming.',
    contactEmail: 'dev@skymavis.com',
  },
  {
    title: 'Cloud Solutions Architect',
    company: 'CMC Global',
    location: 'Hanoi, Vietnam',
    salary: '$3,000 - $5,000/month',
    requirements: 'AWS/Azure/GCP certified, cloud architecture, microservices, serverless, security best practices',
    description: 'CMC Global needs Cloud Architects to design enterprise cloud solutions for international clients.',
    contactEmail: 'cloud-team@cmcglobal.com.vn',
  },
  {
    title: 'UI/UX Designer',
    company: 'Ến Studio',
    location: 'Ho Chi Minh City, Vietnam',
    salary: '$1,500 - $2,500/month',
    requirements: 'Figma, Adobe XD, user research, wireframing, prototyping, design systems, responsive design',
    description: 'Creative design studio looking for talented UI/UX Designers to create beautiful digital experiences.',
    contactEmail: 'design@enstudio.vn',
  },
  {
    title: 'Cybersecurity Analyst',
    company: 'VNPT Technology',
    location: 'Hanoi, Vietnam',
    salary: '$2,000 - $3,500/month',
    requirements: 'Network security, penetration testing, SIEM tools, incident response, security certifications (CEH/CISSP)',
    description: 'VNPT Technology is building its security team. Join us to protect critical national infrastructure.',
    contactEmail: 'security@vnpt.vn',
  },
  {
    title: 'Python Developer (Remote)',
    company: 'Andela',
    location: 'Remote (Vietnam eligible)',
    salary: '$2,500 - $4,500/month',
    requirements: 'Python, Django/FastAPI, PostgreSQL, REST APIs, Docker, agile development, English communication',
    description: 'Andela connects top talent with global companies. Work remotely with US/EU tech companies as a Python Developer.',
    contactEmail: 'talent@andela.com',
  },
];

async function generateEmbedding(text: string): Promise<number[]> {
  const response = await genai.models.embedContent({
    model: 'gemini-embedding-001',
    contents: text,
  });
  return response.embeddings?.[0]?.values || [];
}

async function main() {
  console.log('🌱 Starting seed process...');

  // Enable pgvector extension
  try {
    await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS vector');
    console.log('✅ pgvector extension enabled');
  } catch (e) {
    console.log('ℹ️  pgvector extension may already exist, continuing...');
  }

  // Create demo user with FIXED id to match frontend DEMO_USER_ID = 'demo-user-id'
  // Guard: if another user exists with same email but different id, delete it first
  const existingByEmail = await prisma.user.findUnique({ where: { email: 'demo@jobhunter.com' } });
  if (existingByEmail && existingByEmail.id !== 'demo-user-id') {
    console.log(`⚠️  Existing user found with different id (${existingByEmail.id}), removing...`);
    await prisma.user.delete({ where: { id: existingByEmail.id } });
  }

  const user = await prisma.user.upsert({
    where: { id: 'demo-user-id' },
    update: { name: 'Demo User', email: 'demo@jobhunter.com' },
    create: {
      id: 'demo-user-id',
      name: 'Demo User',
      email: 'demo@jobhunter.com',
    },
  });
  console.log(`✅ Demo user ready: id=${user.id} (${user.email})`);

  // Seed job posts — skip if already seeded to avoid duplicates
  const existingJobCount = await prisma.jobPost.count();
  if (existingJobCount >= mockJobs.length) {
    console.log(`\nℹ️  DB already has ${existingJobCount} job posts — skipping job seed.`);
    console.log('\n🎉 Seed completed!');
    console.log(`   - User: ${user.email} (ID: ${user.id})`);
    console.log(`   - Jobs: ${existingJobCount} posts already in DB`);
    return;
  }

  console.log(`\n📋 Seeding ${mockJobs.length} job posts...`);

  for (let i = 0; i < mockJobs.length; i++) {
    const job = mockJobs[i];
    console.log(`  [${i + 1}/${mockJobs.length}] ${job.title} @ ${job.company}`);

    // Create job post
    const jobPost = await prisma.jobPost.create({
      data: {
        title: job.title,
        company: job.company,
        location: job.location,
        salary: job.salary,
        requirements: job.requirements,
        description: job.description,
        contactEmail: job.contactEmail,
        source: 'mock',
      },
    });

    // Generate and store embedding
    try {
      const embeddingText = `${job.title}. Requirements: ${job.requirements}. ${job.description}`;
      const embedding = await generateEmbedding(embeddingText);

      if (embedding.length > 0) {
        const vectorStr = `[${embedding.join(',')}]`;
        await prisma.$executeRawUnsafe(
          `UPDATE job_posts SET embedding = $1::vector WHERE id = $2`,
          vectorStr,
          jobPost.id,
        );
        console.log(`    ✅ Embedding stored (${embedding.length}d)`);
      }
    } catch (err) {
      console.error(`    ❌ Embedding failed: ${err}`);
    }

    // Small delay to avoid rate limiting
    if (i < mockJobs.length - 1) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  console.log('\n🎉 Seed completed successfully!');
  console.log(`   - User: ${user.email} (ID: ${user.id})`);
  console.log(`   - Jobs: ${mockJobs.length} posts created`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
