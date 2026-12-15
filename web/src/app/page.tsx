import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NetworkBanner from "@/components/NetworkBanner";
import HomeClient from "@/components/HomeClient";
import styles from "../styles/page.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <Header />
      <NetworkBanner />
      <HomeClient />
      <Footer />
    </div>
  );
}
