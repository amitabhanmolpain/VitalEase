import { useState } from "react";
import { ChevronRight } from "lucide-react";

const MOOD_SCENES = {
  Tired: {
    speaker: "Monk",
    line: "Sit with me a while. There is no hurry.",
    image: "/landing/monk-temple.jpg",
  },
  Anxious: {
    speaker: "Monk",
    line: "Sit with me a while. There is no hurry.",
    image: "/landing/monk-temple.jpg",
  },
  Overwhelmed: {
    speaker: "Saint",
    line: "Whatever you carry, you can set it down here. Shall we look at it together?",
    image: "/landing/saint-room.jpg",
  },
  Angry: {
    speaker: "Obsidian Court",
    line: "Turn down the heat. Step inside and let it out safely.",
    image: "/landing/anger-court.jpg",
  },
  "Just curious": {
    speaker: "Mira",
    line: "Welcome. Take your time. How are you arriving today?",
    image: "/landing/mira-lobby.jpg",
  },
};

const MOODS = ["Tired", "Anxious", "Overwhelmed", "Angry", "Just curious"];

const MOOD_CHIP_COLORS = {
  Tired: "bg-[#BCE0FD] hover:bg-[#a9d6fc]",
  Anxious: "bg-[#D5C7FF] hover:bg-[#c6b3ff]",
  Overwhelmed: "bg-[#FDD0DC] hover:bg-[#fcbecf]",
  Angry: "bg-[#FFC19E] hover:bg-[#ffb287]",
  "Just curious": "bg-white hover:bg-[#F3FAF7]",
};

/**
 * Retro pixel-art Hero section matching the warm cream-and-gold design
 * with mood arrival chips and a framed in-game guide preview card.
 */
const Hero = ({ onGetStarted }) => {
  const [selectedMood, setSelectedMood] = useState(null);

  const activeScene = selectedMood ? MOOD_SCENES[selectedMood] : MOOD_SCENES.Tired;

  const handleSelectMood = (mood) => {
    setSelectedMood(mood);
    try {
      localStorage.setItem("vitalease_arrival_mood", mood);
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
  };

  return (
    <section
      id="home"
      className="w-full py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
    >
      {/* Left Column: Pixel Heading, Intro Copy, Mood Arrival Chips, Primary CTA */}
      <div className="lg:col-span-5 flex flex-col items-start">
        <h1 className="font-pixel-title text-[24px] sm:text-[30px] xl:text-[34px] leading-[1.48] text-[#131126] tracking-tight">
          Your mind&apos;s
          <br />
          safe place.
        </h1>

        <p className="font-retro-mono text-[13px] sm:text-[14px] leading-[1.75] text-[#24213A] mt-5 max-w-[440px]">
          Gentle games and caring guides to help you through stress, burnout and worry. No pressure. Go at your own pace.
        </p>

        <p className="font-retro-mono font-bold text-[12px] sm:text-[13px] text-[#131126] mt-7 mb-3">
          How are you arriving today?
        </p>

        <div className="flex flex-wrap gap-2.5 max-w-[430px]" role="group" aria-label="Choose how you are arriving today">
          {MOODS.map((mood) => {
            const isSelected = selectedMood === mood;
            return (
              <button
                key={mood}
                type="button"
                onClick={() => handleSelectMood(mood)}
                aria-pressed={isSelected}
                className={`border-2 border-[#131126] rounded-md px-3.5 py-1.5 font-retro-mono text-xs text-[#131126] transition ${
                  MOOD_CHIP_COLORS[mood]
                } ${
                  isSelected
                    ? "font-bold ring-2 ring-[#6847FF] shadow-[3px_3px_0_#131126]"
                    : "font-normal shadow-[2px_2px_0_#131126]"
                }`}
              >
                {mood}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onGetStarted}
          className="mt-8 bg-[#6847FF] hover:bg-[#5837f0] border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-md px-7 py-3.5 font-retro-mono font-bold text-sm text-white inline-flex items-center gap-1.5 transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#131126]"
        >
          <span>Step inside</span>
          <ChevronRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* Right Column: Framed Game Preview + Floating Dialogue Card */}
      <div className="lg:col-span-7 relative pb-10 sm:pb-14">
        <div className="border-[3px] border-[#131126] shadow-[7px_7px_0_#131126] rounded-xl overflow-hidden bg-[#131126]">
          <img
            src={activeScene.image}
            alt={`${activeScene.speaker} in Reflection Room`}
            className="w-full h-[260px] sm:h-[340px] md:h-[380px] object-cover object-center block"
          />
        </div>

        <div className="relative z-10 -mt-10 sm:-mt-12 ml-auto mr-3 sm:mr-6 w-[90%] sm:w-[78%] bg-white border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-md px-5 py-4">
          <p className="font-retro-mono font-bold text-sm text-[#131126] mb-1">
            {activeScene.speaker}
          </p>
          <p className="font-retro-mono text-xs sm:text-[13px] leading-relaxed text-[#24213A]">
            {activeScene.line}
          </p>
        </div>
      </div>
    </section>
  );
};

export default Hero;
