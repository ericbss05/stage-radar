import Banner from "@/components/Banner";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Hero from "@/components/Hero";

export default function Page() {
  return (
    <>
      <Banner />
      <Header />
      <main id="top">
        <Hero />
      </main>
      <Contact />
      <Footer />
    </>
  );
}
