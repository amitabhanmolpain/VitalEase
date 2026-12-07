/**
 * "Find your calm" section replacing About Us, matching the 4-room mood grid.
 */
const ROOM_CARDS = [
  {
    id: "burnout",
    title: "Rest is not weakness",
    subtitle: "Burnout room. Slow down and recharge.",
    bgClass: "bg-[#F5B700]",
    mood: "Tired",
  },
  {
    id: "anger",
    title: "Turn down the heat",
    subtitle: "Anger room. Let it out safely.",
    bgClass: "bg-[#FF7466]",
    mood: "Angry",
  },
  {
    id: "anxiety",
    title: "Quiet the noise",
    subtitle: "Anxiety room. Breathe and ground yourself.",
    bgClass: "bg-[#FDF5DC]",
    mood: "Anxious",
  },
  {
    id: "affirmation",
    title: "Hear something kind",
    subtitle: "Affirmation room. Gentle words for you.",
    bgClass: "bg-[#F5B700]",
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
    <section id="Rooms" className="w-full py-24 md:py-36">
      <div className="mb-12">
        <h2 className="font-pixel-title text-[24px] sm:text-[28px] leading-[1.4] text-[#14120F]">
          Find your calm
        </h2>
        <p className="font-retro-mono text-xs sm:text-[14px] text-[#2F2A22] mt-3.5">
          Pick a room. Each one is made for a different mood.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {ROOM_CARDS.map((room) => (
          <button
            key={room.id}
            type="button"
            onClick={() => handleCardClick(room.mood)}
            className={`${room.bgClass} border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-lg p-7 min-h-[180px] text-left flex flex-col justify-start transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#14120F] active:translate-x-[1px] active:translate-y-[1px]`}
          >
            <h3 className="font-retro-mono font-bold text-[16px] leading-snug text-[#14120F] mb-3">
              {room.title}
            </h3>
            <p className="font-retro-mono text-[13px] leading-relaxed text-[#242019]">
              {room.subtitle}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
};

export default About;
