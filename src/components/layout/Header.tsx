"use client";

import Link from "next/link";
import styles from "./header.module.scss";
import Image from "next/image";
import MobileMenu from "./MobileMenu";
import { getNavItems } from "./navItems";
import type { SiteContentMap } from "@/lib/content";
import { useState } from "react";

interface HeaderProps {
  currentPage?: string;
  transparent?: boolean;
  siteContent: SiteContentMap;
}

export default function Header({ currentPage = "", transparent = false, siteContent }: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const c = siteContent;

  const navItems = getNavItems(c);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header className={`${styles.header} ${transparent ? styles.transparent : ''}`}>
      <div className={styles.navbar}>
        <div className={styles.logo}>
          <Link href="/" className={styles.logoText}>
            <div className={styles.logoImage}>
              <Image
                src={c['header/logo']}
                alt={"Logo Ailleurs en Douceur"}
                height={500}
                width={500}
              />
            </div>
            <div className={styles.logoTextContainer}>
              <span className={styles.logoTitle}>{c['general/title']}</span>
              <span className={styles.logoSubtitle}>{c['general/subtitle']}</span>
            </div>
          </Link>
        </div>
        
        <nav className={styles.navMenu}>
          <ul className={styles.navList}>
            {navItems.map((item) => (
              <li
                key={item.href}
                className={`${styles.navItem} ${item.children ? styles.navItemDropdown : ""}`}
              >
                <Link
                  href={item.href}
                  className={`${styles.navLink} ${currentPage === item.href ? styles.navLinkActive : ""}`}
                >
                  {item.label}
                  {item.children && (
                    <svg className={styles.navChevron} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </Link>
                {item.children && (
                  <ul className={styles.dropdownMenu}>
                    {item.children.map((child) => (
                      <li key={child.href} className={styles.dropdownItem}>
                        <Link href={child.href} className={styles.dropdownLink}>
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.ctaButton}>
          <Link href="/contact" className={styles.button}>
            {c['header/button']}
          </Link>
        </div>

        <button className={styles.hamburgerButton} onClick={toggleMobileMenu} aria-label="Ouvrir le menu mobile">
          <svg className={styles.hamburgerIcon} viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">
            <path opacity="0.5" fillRule="evenodd" clipRule="evenodd" d="M24 10H0V6H24V10Z" fill="currentColor" />
            <path opacity="0.5" fillRule="evenodd" clipRule="evenodd" d="M24 18H0V14H24V18Z" fill="currentColor" />
            <path opacity="0.5" fillRule="evenodd" clipRule="evenodd" d="M24 26H0V22H24V26Z" fill="currentColor" />
          </svg>
        </button>
      </div>

      <MobileMenu isOpen={isMobileMenuOpen} onClose={toggleMobileMenu} currentPage={currentPage} siteContent={c} />
    </header>
  );
}
