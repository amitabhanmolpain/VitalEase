/**
 * "Meet your guides" section displaying the 4 in-game companions seamlessly.
 */
const GUIDES = [
  {
    id: "monk",
    name: "Monk",
    description: "Sit in quiet. Breathe and slow down.",
    image: "/landing/monk-temple.jpg",
  },
  {
    id: "saint",
    name: "Saint",
    description: "Reflect on what weighs on you.",
    image: "/landing/saint-room.jpg",
  },
  {
    id: "mira",
    name: "Mira",
    description: "Not sure where to start? Ask Mira.",
    image: "/landing/mira-lobby.jpg",
  },
  {
    id: "radio",
    name: "Magical Radio",
    description: "Music picked for your mood.",
    image: "/landing/magical-radio.jpg",
  },
];

const Services = () => (
  <section id="Guides" className="w-full py-24 md:py-36">
    <h2 className="font-pixel-title text-[24px] sm:text-[28px] leading-[1.4] text-[#131126] mb-12">
      Meet your guides
    </h2>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {GUIDES.map((guide) => (
        <article
          key={guide.id}
          className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-lg overflow-hidden flex flex-col"
        >
          <div className="w-full h-[180px] sm:h-[195px] bg-[#131126] border-b-[3px] border-[#131126] overflow-hidden">
            <img
              src={guide.image}
              alt={guide.name}
              className="w-full h-full object-cover object-center block"
            />
          </div>
          <div className="p-5 flex-1">
            <h3 className="font-retro-mono font-bold text-[15px] text-[#131126] mb-2">
              {guide.name}
            </h3>
            <p className="font-retro-mono text-[13px] leading-relaxed text-[#24213A]">
              {guide.description}
            </p>
          </div>
        </article>
      ))}
    </div>
  </section>
);

export default Services;
