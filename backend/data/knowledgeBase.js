// backend/data/knowledgeBase.js
//
// This is the "source of truth" for the RAG chatbot. Every chunk here is
// pulled directly from the portfolio's own content (About, Hero, Experience,
// Projects, Skills, Certificates, Contact).
//
// To update the chatbot's knowledge, just edit this file — no retraining,
// no vector DB, nothing else to touch.

const knowledgeBase = [
  {
    id: "about",
    title: "About Mohit",
    content:
      "I am Mohit Gupta, a final-year Computer Engineering student with a strong " +
      "foundation in full-stack web and mobile development. I build secure, " +
      "user-friendly applications using the MERN stack (MongoDB, Express, React, " +
      "Node.js) and Kotlin for Android development. I have hands-on experience " +
      "with AWS Cloud Foundations and Firebase integration. I've proven my ability " +
      "to deliver technical solutions through projects involving AES encryption " +
      "and start-up portal design during academic and internship roles. I identify " +
      "as a Computer Engineer, a Full-Stack Developer, and an Android App Developer.",
  },
  {
    id: "contact",
    title: "Contact Details",
    content:
      "You can reach Mohit Gupta by email at mohitvijaygupta17@gmail.com, or by " +
      "phone/call at +91 9819365687. He is based in Mumbai, India. His LinkedIn " +
      "profile is linkedin.com/in/mohit-gupta-9237b9263 and his GitHub profile is " +
      "github.com/Momoz-17. He is currently looking for new opportunities and " +
      "welcomes messages from recruiters, collaborators, or anyone with questions " +
      "about his work. There is also a contact form on this portfolio site to " +
      "send him a message directly.",
  },
  {
    id: "skills",
    title: "Technical Skills",
    content:
      "Mohit's technical toolkit includes: Languages — JavaScript, PHP, Python, " +
      "Kotlin. Frameworks & Libraries — React.js, Node.js, Express.js, Tailwind " +
      "CSS, Bootstrap. Databases — MongoDB, MySQL. Tools & Cloud — AWS, Git & " +
      "GitHub, Postman, VS Code. He also has experience with Firebase, " +
      "TypeScript, React Native, Supabase, PostgreSQL, and Cloudinary from his " +
      "project work.",
  },
  {
    id: "experience",
    title: "Work Experience",
    content:
      "Mohit worked as an Android Developer Intern at Compozent from December " +
      "2024 to January 2025. During this internship, he focused on deepening his " +
      "expertise in mobile app architecture. He developed a functional Messenger " +
      "App and integrated Firebase Auth and Database into it. The internship used " +
      "Kotlin, Firebase, and Android Studio.",
  },
  {
    id: "certificates",
    title: "Certifications",
    content:
      "Mohit holds the following certifications: (1) AWS Academy Cloud " +
      "Foundations from AWS Academy. (2) Full Stack Developer Bootcamp from " +
      "GeeksforGeeks. (3) Python for Data Science from NPTEL.",
  },
  {
    id: "project-cryptography",
    title: "Project: Cryptography - Communication Privacy",
    content:
      "One of Mohit's projects is 'Cryptography: Communication Privacy', a " +
      "secure web chat application using AES encryption and SHA-256 " +
      "authentication. Messages are stored encrypted, ensuring privacy for " +
      "participants. Built with PHP, JavaScript, XAMPP, AES, and SHA-256. Code: " +
      "github.com/Momoz-17/3rd-year-project.",
  },
  {
    id: "project-android-chat",
    title: "Project: Android Chat App",
    content:
      "Mohit built an Android Chat App — a real-time messaging application " +
      "featuring one-to-one messaging, live synchronization, and secure " +
      "Firebase authentication. Built with Kotlin, Firebase, and Android Studio. " +
      "Code: github.com/Momoz-17/App-in-Kotlin.",
  },
  {
    id: "project-spam-detection",
    title: "Project: Email Spam Detection",
    content:
      "Mohit created an Email Spam Detection project — a machine learning " +
      "mini-project designed to classify and detect spam emails with high " +
      "accuracy. Built with Python, Machine Learning, and NLP. Code: " +
      "github.com/Momoz-17/Machine-Learning-mini-project.",
  },
  {
    id: "project-finance-tracker",
    title: "Project: Finance Tracker",
    content:
      "Mohit built a Finance Tracker — a personal finance management tool " +
      "designed to track income, expenses, and budgets with intuitive data " +
      "visualizations. Built with JavaScript, React, Node.js, Express, and " +
      "MongoDB. Code: github.com/Momoz-17/Finance-Tracker.",
  },
  {
    id: "project-silent-complain",
    title: "Project: Silent Complain System",
    content:
      "Mohit developed the Silent Complain System — a secure and anonymous " +
      "platform for submitting complaints and feedback safely without revealing " +
      "user identity. Built with JavaScript, React, Node.js, Express, and " +
      "MongoDB. Live demo: complain-system-rgy3.onrender.com. Code: " +
      "github.com/Momoz-17/Silent-Complain-System.",
  },
  {
    id: "project-connection-building",
    title: "Project: Connection Building",
    content:
      "Mohit built Connection Building — a professional networking platform " +
      "focused on linking individuals, sharing ideas, and creating meaningful " +
      "career relationships. Built with JavaScript, React, Node.js, Express, " +
      "and MongoDB. Code: github.com/Momoz-17/Connection-Building.",
  },
  {
    id: "project-local-helper",
    title: "Project: Local Helper",
    content:
      "Mohit created Local Helper — a community-focused application designed " +
      "to bridge the gap between local service providers and residents in need " +
      "of assistance. Built with JavaScript, React, Node.js, Express, and " +
      "MongoDB. Live demo: local-helper-bomy.onrender.com. Code: " +
      "github.com/Momoz-17/Local-Helper.",
  },
  {
    id: "project-misty-bakers",
    title: "Project: Misty Bakers",
    content:
      "Mohit built Misty Bakers — a full-stack e-commerce cake platform " +
      "featuring weight-based pricing tiers, cart management, and a robust " +
      "admin dashboard for product inventory tracking. Built with React, " +
      "Node.js, Express, MongoDB, Tailwind CSS, TypeScript, Firebase, and " +
      "Cloudinary. Live demo: misty-bakers-1.onrender.com. Code: " +
      "github.com/Momoz-17/Misty-Bakers.",
  },
  {
    id: "project-instant-feed",
    title: "Project: Instant Feed App",
    content:
      "Mohit built the Instant Feed App — a real-time data delivery " +
      "application focused on low-latency updates and seamless background " +
      "synchronization for content streams. Built with React Native, Supabase, " +
      "Expo + Expo Router, PostgreSQL, and TypeScript. Code: " +
      "github.com/Momoz-17/Instant-Feed-App.",
  },
];

module.exports = knowledgeBase;