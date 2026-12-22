import { PrismaClient, RoleCode } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DISTRICTS = [
  { code: "COL", nameEn: "COLOMBO", nameTa: "கொழும்பு", nameSi: "කොළඹ", province: "Western" },
  { code: "GAM", nameEn: "GAMPAHA", nameTa: "கம்பஹா", nameSi: "ගම්පහ", province: "Western" },
  { code: "KAL", nameEn: "KALUTARA", nameTa: "களுத்துறை", nameSi: "කළුතර", province: "Western" },
  { code: "MTL", nameEn: "MATALE", nameTa: "மாத்தளை", nameSi: "මාතලේ", province: "Central" },
  { code: "KAN", nameEn: "KANDY", nameTa: "கண்டி", nameSi: "මහනුවර", province: "Central" },
  { code: "NUW", nameEn: "NUWARA ELIYA", nameTa: "நுவரெலியா", nameSi: "නුවරඑළිය", province: "Central" },
  { code: "GAL", nameEn: "GALLE", nameTa: "காலி", nameSi: "ගාල්ල", province: "Southern" },
  { code: "MAT", nameEn: "MATARA", nameTa: "மாத்தறை", nameSi: "මාතර", province: "Southern" },
  { code: "HAM", nameEn: "HAMBANTOTA", nameTa: "அம்பாந்தோட்டை", nameSi: "හම්බන්තොට", province: "Southern" },
  { code: "JAF", nameEn: "JAFFNA", nameTa: "யாழ்ப்பாணம்", nameSi: "යාපනය", province: "Northern" },
  { code: "KIL", nameEn: "KILINOCHCHI", nameTa: "கிளிநொச்சி", nameSi: "කිලිනොච්චිය", province: "Northern" },
  { code: "MAN", nameEn: "MANNAR", nameTa: "மன்னார்", nameSi: "මන්නාරම", province: "Northern" },
  { code: "MUL", nameEn: "MULLAITIVU", nameTa: "முல்லைத்தீவு", nameSi: "මුලතිව්", province: "Northern" },
  { code: "VAV", nameEn: "VAVUNIYA", nameTa: "வவுனியா", nameSi: "වවුනියාව", province: "Northern" },
  { code: "TRI", nameEn: "TRINCOMALEE", nameTa: "திருகோணமலை", nameSi: "ත්‍රිකුණාමලය", province: "Eastern" },
  { code: "BAT", nameEn: "BATTICALOA", nameTa: "மட்டக்களப்பு", nameSi: "මඩකලපුව", province: "Eastern" },
  { code: "AMP", nameEn: "AMPARA", nameTa: "அம்பாறை", nameSi: "අම්පාර", province: "Eastern" },
  { code: "PUT", nameEn: "PUTTALAM", nameTa: "புத்தளம்", nameSi: "පුත්තලම", province: "North Western" },
  { code: "KUR", nameEn: "KURUNEGALA", nameTa: "குருநாகல்", nameSi: "කුරුණෑගල", province: "North Western" },
  { code: "ANU", nameEn: "ANURADHAPURA", nameTa: "அனுராதபுரம்", nameSi: "අනුරාධපුරය", province: "North Central" },
  { code: "POL", nameEn: "POLONNARUWA", nameTa: "பொலன்னறுவை", nameSi: "පොළොන්නරුව", province: "North Central" },
  { code: "BAD", nameEn: "BADULLA", nameTa: "பதுளை", nameSi: "බදුල්ල", province: "Uva" },
  { code: "MON", nameEn: "MONARAGALA", nameTa: "மொனராகலை", nameSi: "මොණරාගල", province: "Uva" },
  { code: "KEG", nameEn: "KEGALLE", nameTa: "கேகாலை", nameSi: "කෑගල්ල", province: "Sabaragamuwa" },
  { code: "RAT", nameEn: "RATNAPURA", nameTa: "இரத்தினபுரி", nameSi: "රත්නපුර", province: "Sabaragamuwa" },
];

const STREAMS = [
  { code: "BIO", nameEn: "Biological Science", nameTa: "உயிரியல் விஞ்ஞானம்", nameSi: "ජීව විද්‍යාව" },
  { code: "PHY", nameEn: "Physical Science", nameTa: "பௌதிக விஞ்ஞானம்", nameSi: "භෞතික විද්‍යාව" },
  { code: "COM", nameEn: "Commerce", nameTa: "வணிகம்", nameSi: "වාණිජ" },
  { code: "ART", nameEn: "Arts", nameTa: "கலை", nameSi: "කලා" },
  { code: "ET", nameEn: "Engineering Technology", nameTa: "பொறியியல் தொழில்நுட்பம்", nameSi: "ඉංජිනේරු තාක්ෂණවේදය" },
  { code: "BST", nameEn: "Biosystems Technology", nameTa: "உயிர்முறைமைகள் தொழில்நுட்பம்", nameSi: "ජෛව පද්ධති තාක්ෂණවේදය" },
];

const SUBJECTS = [
  { code: "BIO", nameEn: "Biology", nameTa: "உயிரியல்", nameSi: "ජීව විද්‍යාව", category: "Science" },
  { code: "CHE", nameEn: "Chemistry", nameTa: "இரசாயனவியல்", nameSi: "රසායන විද්‍යාව", category: "Science" },
  { code: "PHY", nameEn: "Physics", nameTa: "பௌதிகவியல்", nameSi: "භෞතික විද්‍යාව", category: "Science" },
  { code: "CM", nameEn: "Combined Mathematics", nameTa: "இணைந்த கணிதம்", nameSi: "සංයුක්ත ගණිතය", category: "Science" },
  { code: "AGR", nameEn: "Agricultural Science", nameTa: "விவசாய விஞ்ஞானம்", nameSi: "කෘෂි විද්‍යාව", category: "Science" },
  { code: "ICT", nameEn: "Information & Communication Technology", nameTa: "தகவல் தொடர்பாடல் தொழில்நுட்பம்", nameSi: "තොරතුරු හා සන්නිවේදන තාක්ෂණය", category: "Technology" },
  { code: "ACC", nameEn: "Accounting", nameTa: "கணக்கீடு", nameSi: "ගිණුම්කරණය", category: "Commerce" },
  { code: "BST_SUB", nameEn: "Business Studies", nameTa: "வணிகக் கல்வி", nameSi: "ව්‍යාපාර අධ්‍යයනය", category: "Commerce" },
  { code: "ECO", nameEn: "Economics", nameTa: "பொருளியல்", nameSi: "ආර්ථික විද්‍යාව", category: "Commerce" },
  { code: "ET_SUB", nameEn: "Engineering Technology", nameTa: "பொறியியல் தொழில்நுட்பம்", nameSi: "ඉංජිනේරු තාක්ෂණවේදය", category: "Technology" },
  { code: "BST_TECH", nameEn: "Biosystems Technology", nameTa: "உயிர்முறைமைகள் தொழில்நுட்பம்", nameSi: "ජෛව පද්ධති තාක්ෂණවේදය", category: "Technology" },
  { code: "SFT", nameEn: "Science for Technology", nameTa: "தொழில்நுட்பத்திற்கான விஞ்ஞானம்", nameSi: "තාක්ෂණවේදය සඳහා විද්‍යාව", category: "Technology" },
  { code: "POL", nameEn: "Political Science", nameTa: "அரசியல் விஞ்ஞானம்", nameSi: "දේශපාලන විද්‍යාව", category: "Arts" },
  { code: "GEO", nameEn: "Geography", nameTa: "புவியியல்", nameSi: "භූගෝල විද්‍යාව", category: "Arts" },
  { code: "HIS", nameEn: "History", nameTa: "வரலாறு", nameSi: "ඉතිහාසය", category: "Arts" },
  { code: "LOG", nameEn: "Logic & Scientific Method", nameTa: "தருக்கமும் விஞ்ஞான முறையும்", nameSi: "තර්ක ශාස්ත්‍රය හා විද්‍යාත්මක ක්‍රමය", category: "Arts" },
  { code: "SIN", nameEn: "Sinhala", nameTa: "சிங்களம்", nameSi: "සිංහල", category: "Arts" },
  { code: "TAM", nameEn: "Tamil", nameTa: "தமிழ்", nameSi: "දෙමළ", category: "Arts" },
  { code: "ENG", nameEn: "English", nameTa: "ஆங்கிலம்", nameSi: "ඉංග්‍රීසි", category: "Arts" },
  { code: "BCS", nameEn: "Buddhist Civilization", nameTa: "பௌத்த நாகரிகம்", nameSi: "බෞද්ධ ශිෂ්ටාචාරය", category: "Arts" },
  { code: "HCS", nameEn: "Hindu Civilization", nameTa: "இந்து நாகரிகம்", nameSi: "හින්දු ශිෂ්ටාචාරය", category: "Arts" },
  { code: "ICS", nameEn: "Islamic Civilization", nameTa: "இஸ்லாமிய நாகரிகம்", nameSi: "ඉස්ලාම් ශිෂ්ටාචාරය", category: "Arts" },
  { code: "MEDIA", nameEn: "Communication & Media Studies", nameTa: "தொடர்பாடலும் ஊடகக் கல்வியும்", nameSi: "සන්නිවේදනය හා මාධ්‍ය අධ්‍යයනය", category: "Arts" },
];

const PERMISSIONS = [
  { code: "student:profile:own", name: "Manage Own Student Profile" },
  { code: "student:preferences:own", name: "Manage Own Preference Lists" },
  { code: "student:eligibility:check", name: "Run Eligibility Check" },
  { code: "admin:universities:manage", name: "Manage Universities & Programmes" },
  { code: "admin:eligibility:manage", name: "Manage Eligibility Rules" },
  { code: "admin:handbooks:manage", name: "Upload & Process Handbooks" },
  { code: "admin:cutoffs:verify", name: "Verify & Publish Historical Cut-Offs" },
  { code: "admin:students:view", name: "View Student Records" },
  { code: "superadmin:users:manage", name: "Manage Admin Accounts & Roles" },
  { code: "superadmin:settings:manage", name: "Manage Global System Settings" },
  { code: "superadmin:audit:view", name: "View Audit Logs" },
];

async function main() {
  console.log("Seeding UGC Pathfinder database...");

  // 1. Roles & Permissions
  const permMap = new Map<string, string>();
  for (const p of PERMISSIONS) {
    const perm = await prisma.permission.upsert({
      where: { code: p.code },
      update: { name: p.name },
      create: p,
    });
    permMap.set(p.code, perm.id);
  }

  const roleDefs: { code: RoleCode; name: string; perms: string[] }[] = [
    { code: RoleCode.PUBLIC, name: "Public Visitor", perms: [] },
    {
      code: RoleCode.STUDENT,
      name: "Student",
      perms: ["student:profile:own", "student:preferences:own", "student:eligibility:check"],
    },
    {
      code: RoleCode.ADMIN,
      name: "Administrator",
      perms: [
        "admin:universities:manage",
        "admin:eligibility:manage",
        "admin:handbooks:manage",
        "admin:cutoffs:verify",
        "admin:students:view",
      ],
    },
    {
      code: RoleCode.SUPER_ADMIN,
      name: "Super Administrator",
      perms: PERMISSIONS.map((p) => p.code),
    },
  ];

  const roleMap = new Map<RoleCode, string>();
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name },
      create: { code: r.code, name: r.name },
    });
    roleMap.set(r.code, role.id);

    for (const pCode of r.perms) {
      const permissionId = permMap.get(pCode);
      if (permissionId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId } },
          update: {},
          create: { roleId: role.id, permissionId },
        });
      }
    }
  }

  // 2. Districts
  for (const d of DISTRICTS) {
    await prisma.district.upsert({
      where: { code: d.code },
      update: d,
      create: d,
    });
  }

  // 3. A/L Streams
  for (const s of STREAMS) {
    await prisma.alStream.upsert({
      where: { code: s.code },
      update: s,
      create: s,
    });
  }

  // 4. Subjects
  for (const sub of SUBJECTS) {
    await prisma.subject.upsert({
      where: { code: sub.code },
      update: sub,
      create: sub,
    });
  }

  // 5. Examination Years & Admission Years
  const examYears = [2023, 2024, 2025, 2026];
  const examYearMap = new Map<number, string>();
  for (const y of examYears) {
    const ey = await prisma.examinationYear.upsert({
      where: { year: y },
      update: { label: `G.C.E. (A/L) ${y}` },
      create: { year: y, label: `G.C.E. (A/L) ${y}` },
    });
    examYearMap.set(y, ey.id);
  }

  const admissionYears = [
    { label: "2023/2024", startYear: 2023, endYear: 2024, examYear: 2023, isPublished: true, isCurrentCycle: false },
    { label: "2024/2025", startYear: 2024, endYear: 2025, examYear: 2024, isPublished: true, isCurrentCycle: false },
    { label: "2025/2026", startYear: 2025, endYear: 2026, examYear: 2025, isPublished: true, isCurrentCycle: false },
    { label: "2026/2027", startYear: 2026, endYear: 2027, examYear: 2026, isPublished: false, isCurrentCycle: true },
  ];
  for (const ay of admissionYears) {
    await prisma.admissionYear.upsert({
      where: { label: ay.label },
      update: {
        startYear: ay.startYear,
        endYear: ay.endYear,
        examinationYearId: examYearMap.get(ay.examYear),
        isPublished: ay.isPublished,
        isCurrentCycle: ay.isCurrentCycle,
      },
      create: {
        label: ay.label,
        startYear: ay.startYear,
        endYear: ay.endYear,
        examinationYearId: examYearMap.get(ay.examYear),
        isPublished: ay.isPublished,
        isCurrentCycle: ay.isCurrentCycle,
      },
    });
  }

  // 6. System Settings
  const settings = [
    {
      key: "max_preference_list_items",
      value: { limit: 120, note: "Configurable UGC preference list limit" },
      description: "Maximum number of Uni-Codes allowed in a single student preference list",
    },
    {
      key: "current_admission_cycle",
      value: { label: "2026/2027" },
      description: "Active target admission cycle displayed across the platform",
    },
    {
      key: "disclaimer_text",
      value: {
        en: "UGC Pathfinder provides historical admission information and eligibility guidance for educational decision support. Historical cut-off marks are not guarantees of future admission. Final selection is determined by the official University Grants Commission admission process.",
      },
      description: "Official UGC Pathfinder educational decision-support disclaimer",
    },
  ];
  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, description: s.description },
      create: s,
    });
  }

  // 7. Default Development Accounts (Super Admin, Admin, Demo Student)
  const superAdminHash = await bcrypt.hash("SuperAdmin@2026!", 12);
  await prisma.user.upsert({
    where: { email: "superadmin@ugcpathfinder.lk" },
    update: {},
    create: {
      email: "superadmin@ugcpathfinder.lk",
      passwordHash: superAdminHash,
      fullName: "System Super Administrator",
      roleId: roleMap.get(RoleCode.SUPER_ADMIN)!,
      preferredLanguage: "en",
    },
  });

  const adminHash = await bcrypt.hash("Admin@2026!", 12);
  await prisma.user.upsert({
    where: { email: "admin@ugcpathfinder.lk" },
    update: {},
    create: {
      email: "admin@ugcpathfinder.lk",
      passwordHash: adminHash,
      fullName: "UGC Data Administrator",
      roleId: roleMap.get(RoleCode.ADMIN)!,
      preferredLanguage: "en",
    },
  });

  const studentHash = await bcrypt.hash("Student@2026!", 12);
  const demoStudent = await prisma.user.upsert({
    where: { email: "student.demo@ugcpathfinder.lk" },
    update: {},
    create: {
      email: "student.demo@ugcpathfinder.lk",
      passwordHash: studentHash,
      fullName: "Demo A/L Student",
      roleId: roleMap.get(RoleCode.STUDENT)!,
      preferredLanguage: "en",
    },
  });

  const colombo = await prisma.district.findUnique({ where: { code: "COL" } });
  const bioStream = await prisma.alStream.findUnique({ where: { code: "BIO" } });
  await prisma.studentProfile.upsert({
    where: { userId: demoStudent.id },
    update: {},
    create: {
      userId: demoStudent.id,
      examinationYearId: examYearMap.get(2025),
      districtId: colombo?.id,
      streamId: bioStream?.id,
      officialZScore: "1.9500",
      zScoreVerified: false,
      generalTestMarks: 68,
      englishGrade: "B",
    },
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
