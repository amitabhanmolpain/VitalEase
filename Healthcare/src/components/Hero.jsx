import { Heart } from 'lucide-react';
import styles from '../style';
import { doctor } from '../assets';
import GetStarted from './GetStarted';

const Hero = ({ onGetStarted }) => {
  return (
    <section id="home" className={`flex md:flex-row flex-col ${styles.paddingY}`}>
      <div className={`flex-1 ${styles.flexStart} flex-col xl:px-0 sm:px-16 px-6`}>
        <div className="flex flex-row items-center py-[6px] px-4 bg-discount-gradient rounded-[10px] mb-2">
          <Heart className="w-[20px] h-[20px] text-secondary shrink-0" />
          <p className={`${styles.paragraph} text-white ml-2`}>
            Calm Minds, <span className="text-white">One Gentle Step at a Time</span>
          </p>
        </div>

        <div className="flex flex-row justify-between items-center w-full">
          <h1 className="flex-1 font-poppins font-semibold ss:text-[72px] text-[52px] text-white ss:leading-[100px] leading-[75px]">
            Your Mind&apos;s <br className="sm:block hidden"/>{" "}
            <span className="text-gradient">Safe Place</span>{" "}
          </h1>
          <div className="ss:flex hidden md:mr-4 mr-0">
            <GetStarted onGetStarted={onGetStarted} />
          </div>
        </div>

        <p className={`${styles.paragraph} text-dimWhite max-w-[470px] mt-5`}>
          A calm, welcoming space where gentle guided games, mindful reflection, and soothing tools support your emotional well-being at your own pace.
        </p>
      </div>

      <div className={`flex-1 flex ${styles.flexCenter} md:my-0 my-10 relative`}>
        <img src={doctor} alt="billing" className="w-[100%] h-[100%] relative z-[5] rounded-lg shadow-sm" />

        <div className="absolute z-[0] w-[40%] h-[35%] top-0 pink__gradient"/>
        <div className="absolute z-[1] w-[90%] h-[90%] rounded-full bottom-40 white__gradient"/>
        <div className="absolute z-[0] w-[50%] h-[50%] right-20 bottom-20 blue__gradient"/>
      </div>

      <div className={`ss:hidden ${styles.flexCenter}`}>
        <GetStarted onGetStarted={onGetStarted} />
      </div>
    </section>
  );
};

export default Hero;