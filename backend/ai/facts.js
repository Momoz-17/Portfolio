const github = 'https://github.com/Momoz-17';
const cv = '/Mohit Gupta Resume.pdf';

// Create an approved portfolio fact
function fact(id, title, text, href, tags = '') {
  return {
    id,
    title,
    text,
    href,
    tags
  };
}

// Create a structured project record
function project(
  id,
  title,
  text,
  stack,
  repo,
  db = '',
  demo = ''
) {
  return {
    ...fact(id, title, text, github + '/' + repo),
    tech: stack.split(', '),
    db,
    demo
  };
}

const mern = 'JavaScript, React, Node.js, Express, MongoDB';

module.exports = [

  // PERSONAL INFORMATION

  fact(
    'bio',
    'About Mohit',
    'Mohit Gupta builds full-stack web and Android applications using MERN and Kotlin. His work includes secure messaging, e-commerce and community services.',
    '#about'
  ),

  fact(
    'education',
    'Education',
    'His resume lists Shree L.R. Tiwari College of Engineering, Mumbai University, 2022–2026, with a CGPA of 7.94.',
    cv
  ),

  fact(
    'resume',
    'Download resume',
    'Here is Mohit’s published resume.',
    cv
  ),

  fact(
    'contact',
    'Contact Mohit',
    'Mohit is based in Mumbai, India. You can reach him through his portfolio contact form.',
    '#contact'
  ),

  fact(
    'github',
    'GitHub',
    'Mohit’s GitHub username is Momoz-17.',
    github
  ),

  fact(
    'linkedin',
    'LinkedIn',
    'Here is Mohit’s LinkedIn profile.',
    'https://www.linkedin.com/in/mohit-gupta-9237b9263'
  ),

  // SKILLS

  fact(
    'skills',
    'Technical skills',
    'Mohit works with JavaScript, TypeScript, PHP, Python, Kotlin, React, Node.js, Express, MongoDB, MySQL and Firebase. His toolkit includes Git, Postman and AWS.',
    '#skills'
  ),

  fact(
    'languages',
    'Languages',
    'Mohit’s resume lists English and Hindi.',
    cv
  ),

  // EXPERIENCE

  fact(
    'intern',
    'Compozent',
    'From December 2024 to January 2025, Mohit was an Android Developer Intern at Compozent. He built a messenger with Kotlin, Firebase Authentication and Firebase Database.',
    '#experience'
  ),

  // CERTIFICATIONS

  fact(
    'certs',
    'Certificates',
    'Mohit completed AWS Academy Cloud Foundations, the GeeksforGeeks Full Stack Developer Bootcamp and NPTEL Python for Data Science.',
    '#certificates'
  ),

  fact(
    'badge',
    'Badges',
    'Mohit lists the Postman API Student Expert and AWS Academy badges.',
    '#batches'
  ),

  // FINAL YEAR PROJECT

  fact(
    'final',
    'Community Connect',
    'Mohit’s final-year MERN project for residential societies combines Local Helper and Silent Complain System. He worked on the frontend and backend community workflows.',
    cv,
    'housing societies'
  ),

  // PROJECTS

  project(
    'crypto',
    'Cryptography',
    'Web chat with AES message encryption and SHA-256 hashing.',
    'PHP, JavaScript, AES, SHA-256, MySQL',
    '3rd-year-project',
    'MySQL'
  ),

  project(
    'android',
    'Android Chat App',
    'Real-time one-to-one messaging with Firebase authentication and synchronization.',
    'Kotlin, Firebase, Android Studio',
    'App-in-Kotlin',
    'Firebase Database'
  ),

  project(
    'spam',
    'Email Spam Detection',
    'A Python classifier for spam emails using machine learning and NLP.',
    'Python, Machine Learning, NLP',
    'Machine-Learning-mini-project'
  ),

  project(
    'finance',
    'Finance Tracker',
    'Tracks income, spending and budgets with charts.',
    mern,
    'Finance-Tracker',
    'MongoDB'
  ),

  project(
    'complaints',
    'Silent Complain System',
    'Anonymous complaints and feedback for residents.',
    mern,
    'Silent-Complain-System',
    'MongoDB',
    'https://complain-system-rgy3.onrender.com/'
  ),

  project(
    'network',
    'Connection Building',
    'Professional networking and idea sharing.',
    mern,
    'Connection-Building',
    'MongoDB'
  ),

  project(
    'helper',
    'Local Helper',
    'Connects residents to local service providers.',
    mern,
    'Local-Helper',
    'MongoDB',
    'https://local-helper-bomy.onrender.com/'
  ),

  project(
    'misty',
    'Misty Bakers',
    'Cake e-commerce store with weight-based pricing, a cart and inventory dashboard.',
    'React, Node.js, Express, MongoDB, Tailwind CSS, TypeScript, Firebase, Cloudinary',
    'Misty-Bakers',
    'MongoDB',
    'https://misty-bakers-1.onrender.com/'
  ),

  project(
    'feed',
    'Instant Feed App',
    'Mobile content feed with low-latency updates and background synchronization.',
    'React Native, Supabase, Expo, PostgreSQL, TypeScript',
    'Instant-Feed-App',
    'PostgreSQL',
    'https://expo.dev/accounts/mozzy17/projects/MyApp/builds/b80f79f6-3cd3-4766-8654-f1e9305a69a0'
  )

];