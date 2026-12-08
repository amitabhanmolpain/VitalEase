/**
 * "Meet your guides" section on a white background with colored cards.
 */
const GUIDES = [
  {
    id: "monk",
    role: "Sacred Temple",
    name: "Monk",
    description: "Sit in quiet. Breathe and slow down.",
    image: "/landing/monk-temple.jpg",
    cardBg: "bg-[#FDD0DC]",
  },
  {
    id: "saint",
    role: "Reflection Room",
    name: "Saint",
    description: "Reflect on what weighs on you.",
    image: "/landing/saint-room.jpg",
    cardBg: "bg-[#BCE0FD]",
  },
  {
    id: "mira",
    role: "Palace Lobby",
    name: "Mira",
    description: "Not sure where to start? Ask Mira.",
    image: "/landing/mira-lobby.jpg",
    cardBg: "bg-[#D5C7FF]",
  },
  {
    id: "radio",
    role: "Palace Suite",
    name: "Magical Radio",
    description: "Music picked for your mood.",
    image: "/landing/magical-radio.jpg",
    cardBg: "bg-[#6BE8B9]",
  },
];

const Services = () => (
  <section id="Guides" className="w-full py-24 md:py-32">
    <div className="mb-12">
      <h2 className="font-pixel-title text-[24px] sm:text-[28px] leading-[1.4] text-[#131126]">
        Meet your guides
      </h2>
      <p className="font-retro-mono text-xs sm:text-[14px] text-[#24213A] mt-3.5">
        Gentle companions inside the palace—each waiting quietly whenever you step into their room.
      </p>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {GUIDES.map((guide) => (
        <article
          key={guide.id}
          className={`${guide.cardBg} border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-4 flex flex-col transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#131126]`}
        >
          <div className="w-full h-[170px] sm:h-[180px] bg-[#131126] border-2 border-[#131126] rounded-lg overflow-hidden mb-4">
            <img
              src={guide.image}
              alt={guide.name}
              className="w-full h-full object-cover object-center block"
            />
          </div>
          <div className="px-1 pb-1 flex-1 flex flex-col">
            <span className="inline-block self-start px-2.5 py-0.5 rounded bg-[#131126] text-white font-retro-mono font-bold text-[10px] mb-2.5">
              {guide.role}
            </span>
            <h3 className="font-retro-mono font-bold text-[16px] text-[#131126] mb-1.5">
              {guide.name}
            </h3>
            <p className="font-retro-mono text-xs sm:text-[13px] leading-relaxed text-[#1E1B33]">
              {guide.description}
            </p>
          </div>
        </article>
      ))}
    </div>
  </section>
);

export default Services;
