import {useState} from 'react';
import {BackgroundVideo} from './components/BackgroundVideo';
import {Hero, type HeroAction} from './components/Hero';
import {Navbar, type NavTopic} from './components/Navbar';

const INITIAL_PROMPT =
  'Glad you stopped in. Good taste tends to find us. Now, what are we building?';

const RESPONSES: Record<HeroAction | NavTopic, string> = {
  'Pitch us an idea':
    'Send the deck, the napkin sketch, or the half-formed obsession straight into the ether.',
  'Come work here':
    'We collaborate with builders, dreamers, and visual directors who care unreasonably about craft.',
  'Send a brief hello':
    'Short notes are always welcome. Tell Priyanshu what caught your eye.',
  'See how we operate':
    'Sharp taste, rapid prototyping, and cinematic 3D craft from day one to ship.',
  'Reach me in your dreams':
    'Close your eyes and tune to the violet frequency—you know where to find me.',
  'loves women':
    'Unapologetically devoted to muse, elegance, and timeless feminine energy.',
  'Get in touch':
    'Catch Priyanshu between midnight builds or reach me in your dreams.',
};

export default function App() {
  const [promptState, setPromptState] = useState<{
    message: string;
    startDelay: number;
  }>({
    message: INITIAL_PROMPT,
    startDelay: 600,
  });

  const handleSelect = (key: HeroAction | NavTopic) => {
    setPromptState({
      message: RESPONSES[key],
      startDelay: 80,
    });
  };

  const handleReset = () => {
    setPromptState({
      message: INITIAL_PROMPT,
      startDelay: 120,
    });
  };

  return (
    <div id="top" className="relative min-h-screen w-full overflow-hidden">
      <BackgroundVideo />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[5] pointer-events-none opacity-30 border-2 border-violet-400"
        style={{
          boxShadow:
            'inset 0 0 28px rgba(167, 139, 250, 0.9), inset 0 0 72px rgba(139, 92, 246, 0.55), 0 0 18px rgba(167, 139, 250, 0.85)',
        }}
      />
      <Navbar onSelectTopic={handleSelect} onReset={handleReset} />
      <Hero
        message={promptState.message}
        startDelay={promptState.startDelay}
        onSelectAction={handleSelect}
      />
    </div>
  );
}
