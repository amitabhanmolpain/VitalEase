/**
 * "Find your calm" section replacing About Us, matching the 4-room mood grid.
 */
const ROOM_CARDS = [
  {
    id: "burnout",
    tag: "Burnout room",
    title: "Rest is not weakness",
    subtitle: "Slow down in a quiet candlelit suite and recharge without pressure.",
    bgClass: "bg-[#6847FF]",
    tagBg: "bg-[#131126] text-white",
    titleClass: "text-white",
    subtitleClass: "text-white/90",
    mood: "Tired",
  },
  {
    id: "anger",
    tag: "Anger room",
    title: "Turn down the heat",
    subtitle: "Step into the royal court, speak what burns, and cool down safely.",
    bgClass: "bg-[#FF85A6]",
    tagBg: "bg-[#131126] text-white",
    titleClass: "text-[#131126]",
    subtitleClass: "text-[#241B2F]",
    mood: "Angry",
  },
  {
    id: "anxiety",
    tag: "Anxiety room",
    title: "Quiet the noise",
    subtitle: "Sit with the Monk and follow slow breathing to ground your body and mind.",
    bgClass: "bg-[#6BE8B9]",
    tagBg: "bg-[#131126] text-white",
    titleClass: "text-[#131126]",
    subtitleClass: "text-[#172B25]",
    mood: "Anxious",
  },
  {
    id: "affirmation",
    tag: "Affirmation room",
    title: "Hear something kind",
    subtitle: "Set down heavy thoughts with the Saint and collect gentle reframes.",
    bgClass: "bg-[#BCE0FD]",
    tagBg: "bg-[#131126] text-white",
    titleClass: "text-[#131126]",
    subtitleClass: "text-[#1B2838]",
    mood: "Overwhelmed",
  },
];

const About = ({ onSelectRoom }) => {
  const handleCardClick = (mood) => {
    try {
      localStorage.setItem("vitalease_arrival_mood", mood);
    } catch {
      // Ignore storage errors
    }
    onSelectRoom?.();
  };

  return (
    <section id="Rooms" className="w-full py-24 md:py-32">
      <div className="mb-12">
        <h2 className="font-pixel-title text-[24px] sm:text-[28px] leading-[1.4] text-[#131126]">
          Find your calm
        </h2>
        <p className="font-retro-mono text-xs sm:text-[14px] text-[#24213A] mt-3.5">
          Pick a room. Each one is a small, gentle space with a calming technique built into the play.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {ROOM_CARDS.map((room) => (
          <button
            key={room.id}
            type="button"
            onClick={() => handleCardClick(room.mood)}
            className={`${room.bgClass} border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 min-h-[215px] text-left flex flex-col justify-start transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#131126] active:translate-x-[1px] active:translate-y-[1px]`}
          >
            <span className={`inline-block self-start px-2.5 py-1 rounded font-retro-mono font-bold text-[11px] mb-3.5 ${room.tagBg}`}>
              {room.tag}
            </span>
            <h3 className={`font-retro-mono font-bold text-[16px] leading-snug ${room.titleClass} mb-2.5`}>
              {room.title}
            </h3>
            <p className={`font-retro-mono text-xs sm:text-[13px] leading-relaxed ${room.subtitleClass}`}>
              {room.subtitle}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
};

export default About;
