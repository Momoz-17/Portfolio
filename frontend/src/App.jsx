import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Projects from "./components/Projects";
import Skills from "./components/Skills";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Experience from "./components/Experience";
import Certificates from "./components/Certificates";
import Batch from "./components/Batch";
import ChatWidget from "./components/ChatWidget";
import GlobalCursor from './components/GlobalCursor';

export default function App() {
  return (
    <>
      <GlobalCursor />
      <Navbar />
      <Hero />
      <About />
      <Experience />
      <Projects />
      <Skills />
      <Certificates />
      <Batch />
      <Contact />
      <Footer />
      <ChatWidget />
    </>
  );
}