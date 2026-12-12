import {useState, useEffect} from 'react';

export type NavTopic = 'Get in touch';

interface NavbarProps {
  onSelectTopic: (topic: NavTopic) => void;
  onReset: () => void;
}

export function Navbar({onSelectTopic, onReset}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavClick = (topic: NavTopic) => {
    setMenuOpen(false);
    onSelectTopic(topic);
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-10 px-5 sm:px-8 py-4 sm:py-5 flex justify-between items-center">
        <a
          href="#top"
          aria-label="Reset view"
          onClick={(e) => {
            e.preventDefault();
            setMenuOpen(false);
            onReset();
          }}
          className="flex items-center whitespace-nowrap shrink-0"
        >
          <span
            aria-hidden="true"
            className="text-[25px] sm:text-[30px] text-white select-none leading-none"
            style={{letterSpacing: '-0.02em'}}
          >
            ✳︎
          </span>
        </a>

        <a
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('Get in touch');
          }}
          className="hidden md:inline-block text-[23px] text-white underline underline-offset-2 hover:opacity-70 transition-opacity whitespace-nowrap shrink-0"
        >
          Get in touch
        </a>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          className="md:hidden flex flex-col justify-center items-center gap-[5px] p-2 -mr-2 cursor-pointer"
        >
          <span
            className={`block w-6 h-[2px] bg-white transition-all duration-300 ${
              menuOpen ? 'rotate-45 translate-y-[7px]' : ''
            }`}
          />
          <span
            className={`block w-6 h-[2px] bg-white transition-all duration-300 ${
              menuOpen ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <span
            className={`block w-6 h-[2px] bg-white transition-all duration-300 ${
              menuOpen ? '-rotate-45 -translate-y-[7px]' : ''
            }`}
          />
        </button>
      </header>

      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          setMenuOpen(false);
          onReset();
        }}
        className="fixed bottom-5 left-5 sm:bottom-8 sm:left-8 z-10 text-[20px] sm:text-[26px] tracking-wide text-white whitespace-nowrap hover:opacity-80 transition-opacity"
        style={{fontFamily: 'var(--font-heading)'}}
      >
        P R I Y A N S H U
      </a>

      <div
        aria-hidden={!menuOpen}
        className="md:hidden fixed inset-0 z-[9] bg-black/90 flex flex-col justify-center items-start px-8 gap-8 transition-opacity duration-300"
        style={{
          opacity: menuOpen ? 1 : 0,
          pointerEvents: menuOpen ? 'auto' : 'none',
        }}
      >
        <a
          href="#contact"
          tabIndex={menuOpen ? 0 : -1}
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('Get in touch');
          }}
          className="text-[32px] font-medium text-white underline underline-offset-4 hover:opacity-70 transition-opacity"
        >
          Get in touch
        </a>
      </div>
    </>
  );
}
