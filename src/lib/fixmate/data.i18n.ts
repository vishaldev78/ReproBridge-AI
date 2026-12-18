// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Component content dictionary (EN/HI)
// Mirrors COMPONENTS in data.ts: 7 components, 20 inspection steps.
// stepTitles counts must match each component's inspectionSteps:
// front_wheel 3 · rear_wheel 3 · brake_system 4 · handlebar 3 ·
// seat 2 · chain 3 · pedals 2  (= 20 total per language).
// ═══════════════════════════════════════════════════════════════

import type { Lang } from "./i18n";
import type { GenericComponentText } from "./data";

export interface ComponentI18n {
  name: string;
  description: string;
  purpose: string;
  safetyInfo: string;
  stepTitles: string[];
}

export const COMPONENT_I18N: Record<Lang, Record<string, ComponentI18n>> = {
  en: {
    front_wheel: {
      name: "Front Wheel",
      description:
        "The front wheel carries part of the rider's weight, rolls over road surfaces and steers the bicycle together with the handlebar.",
      purpose: "Supports steering, balance and front braking response.",
      safetyInfo:
        "A loose, wobbling or under-inflated front wheel directly affects steering. Stop riding and have the wheel inspected by a professional if you find a problem.",
      stepTitles: [
        "Check tire condition and inflation.",
        "Spin the wheel and watch for wobble.",
        "Check that the axle nuts or quick-release are secure.",
      ],
    },
    rear_wheel: {
      name: "Rear Wheel",
      description:
        "The rear wheel transfers pedaling power to the ground through the drivetrain and carries most of the rider's weight.",
      purpose: "Propels the bicycle forward and stabilizes the rear of the frame.",
      safetyInfo:
        "A misaligned or loose rear wheel can derail the chain under load. Seek professional inspection if any problem is detected.",
      stepTitles: [
        "Check tire condition and inflation.",
        "Spin the wheel and watch for wobble.",
        "Confirm the wheel is firmly seated in the frame.",
      ],
    },
    brake_system: {
      name: "Brake System",
      description:
        "The brake system uses levers, cables and pads to press against the wheel rim or disc, creating the friction that slows the bicycle down.",
      purpose: "Helps the bicycle slow down and stop.",
      safetyInfo:
        "Brakes are the primary safety system of the bicycle. Any suspected fault requires immediate professional inspection before the next ride.",
      stepTitles: [
        "Check visible brake pad condition.",
        "Look for loose or damaged parts.",
        "Check whether the brake lever feels unusual.",
        "Request professional inspection if something appears damaged.",
      ],
    },
    handlebar: {
      name: "Handlebar",
      description:
        "The handlebar connects to the front fork through the stem and headset, letting the rider steer, balance and operate the brake levers.",
      purpose: "Controls steering direction, balance and front control reach.",
      safetyInfo:
        "A slipping handlebar causes sudden loss of steering control. Tighten it and inspect professionally if any movement is detected.",
      stepTitles: [
        "Check that the handlebar is aligned with the front wheel.",
        "Try to twist the handlebar — it should not move.",
        "Check that grips and levers are secure.",
      ],
    },
    seat: {
      name: "Seat",
      description:
        "The saddle supports the rider's weight and sets the pedaling position. It clamps to the seatpost, which adjusts in height.",
      purpose: "Supports the rider and enables an efficient, comfortable pedaling position.",
      safetyInfo:
        "An unsecured saddle can tilt or slip during rides. Re-clamp it at the correct height before riding.",
      stepTitles: [
        "Check that the saddle is clamped at your riding height.",
        "Try to twist the saddle — it should not move.",
      ],
    },
    chain: {
      name: "Chain",
      description:
        "The chain links the front chainrings to the rear cassette, transferring every pedal stroke into forward motion.",
      purpose: "Transfers pedaling power from the cranks to the rear wheel.",
      safetyInfo:
        "A worn or damaged chain can snap or jam under load. Replace worn chains promptly and have the drivetrain checked.",
      stepTitles: [
        "Look for rust, stiff links or visible damage.",
        "Check chain tension — not loose, not overly tight.",
        "Pedal by hand and listen for grinding noises.",
      ],
    },
    pedals: {
      name: "Pedals",
      description:
        "The pedals are the contact points where leg power enters the drivetrain. They thread into the crank arms on each side.",
      purpose: "Converts the rider's leg power into rotating motion.",
      safetyInfo:
        "A loose pedal can damage the crank arm thread. Tighten pedals securely and check for unusual play.",
      stepTitles: [
        "Check that both pedals spin freely without grinding.",
        "Confirm the pedals are tightened into the crank arms.",
      ],
    },
    // ── MOTORCYCLE template (EN mirrors data.ts; kept for lookup uniformity) ──
    mc_front_wheel: {
      name: "Front Wheel & Fork",
      description:
        "The front wheel and telescopic fork carry the front of the motorcycle, absorb road shocks and work with the handlebar to steer.",
      purpose: "Supports steering, front balance and front braking response.",
      safetyInfo:
        "A loose front wheel or leaking fork seal directly affects steering and braking. Stop riding and seek professional inspection if you find a problem.",
      stepTitles: [
        "Check tire condition and inflation.",
        "Spin the wheel and watch for wobble.",
        "Check the fork and axle for security or oil leaks.",
      ],
    },
    mc_rear_wheel: {
      name: "Rear Wheel & Drive",
      description:
        "The rear wheel transfers engine power to the road through the drive and carries most of the rider's weight.",
      purpose: "Propels the motorcycle forward and stabilizes the rear of the frame.",
      safetyInfo:
        "A misaligned rear wheel or slack drive can fail under load. Seek professional inspection if any problem is detected.",
      stepTitles: [
        "Check tire condition and inflation.",
        "Spin the wheel and watch for wobble or misalignment.",
        "Confirm the wheel is firmly seated and the drive is tensioned.",
      ],
    },
    mc_brakes: {
      name: "Brake System",
      description:
        "The brake system uses levers, fluid or cables and pads or discs to slow the motorcycle down on both wheels.",
      purpose: "Helps the motorcycle slow down and stop safely.",
      safetyInfo:
        "Brakes are the primary safety system of the motorcycle. Any suspected fault requires immediate professional inspection before the next ride.",
      stepTitles: [
        "Check visible brake pad and disc condition.",
        "Check brake fluid level or cable condition.",
        "Pull each lever — it should feel firm, not spongy.",
        "Request professional inspection if something appears damaged.",
      ],
    },
    mc_handlebar: {
      name: "Handlebar & Controls",
      description:
        "The handlebar, levers, mirrors and switchgear let the rider steer, brake, signal and monitor the motorcycle.",
      purpose: "Controls steering direction and rider command inputs.",
      safetyInfo:
        "A slipping handlebar or loose controls cause sudden loss of steering. Tighten and inspect professionally if any movement is detected.",
      stepTitles: [
        "Check that the handlebar is aligned with the front wheel.",
        "Turn the steering — there should be no play or notchiness.",
        "Check that levers, mirrors and switches are secure.",
      ],
    },
    mc_chain: {
      name: "Chain & Sprockets",
      description:
        "The drive chain transfers engine power from the gearbox to the rear wheel through the sprockets.",
      purpose: "Transfers engine power to the rear wheel.",
      safetyInfo:
        "A worn or slack chain can snap or derail under load. Adjust or replace it promptly and have the drive checked.",
      stepTitles: [
        "Look for rust, stiff links or damaged teeth.",
        "Check chain slack against the service manual range.",
        "Rotate the wheel by hand and listen for grinding noises.",
      ],
    },
    mc_lights: {
      name: "Lights & Horn",
      description:
        "The headlight, taillight, indicators and horn make the motorcycle visible and audible to other road users.",
      purpose: "Keeps the rider visible and able to signal intent.",
      safetyInfo:
        "Riding without working lights or a horn is dangerous, especially at night. Replace faulty bulbs or fuses before the next ride.",
      stepTitles: [
        "Test headlight, taillight and both indicators.",
        "Test the horn and brake-light switch.",
      ],
    },
    mc_tyres: {
      name: "Tyres & Pressure",
      description:
        "Both tyres are the only contact points between the motorcycle and the road; pressure and tread decide grip and stability.",
      purpose: "Provides grip, stability and safe handling.",
      safetyInfo:
        "Under-inflated or worn tyres dramatically reduce grip. Inflate to the manual's specification and replace worn tyres promptly.",
      stepTitles: [
        "Check pressure in both tyres when cold.",
        "Inspect tread depth, cracks and embedded objects.",
      ],
    },

    // ── SCOOTER template (EN mirrors data.ts) ──
    sc_deck: {
      name: "Deck & Frame",
      description:
        "The deck and frame carry the rider's weight, house the battery and hold every other part of the scooter together.",
      purpose: "Structural base of the scooter — everything mounts to it.",
      safetyInfo:
        "A cracked deck or unlocked folding latch can collapse under the rider. Stop using the scooter and seek professional inspection.",
      stepTitles: [
        "Check the deck and frame for cracks or dents.",
        "Check that the folding latch (if any) locks firmly.",
      ],
    },
    sc_front_wheel: {
      name: "Front Wheel",
      description:
        "The front wheel rolls over surfaces and steers the scooter together with the handlebar.",
      purpose: "Supports steering and front balance.",
      safetyInfo:
        "A loose or wobbling front wheel directly affects steering. Stop riding and have the wheel inspected if you find a problem.",
      stepTitles: [
        "Check tire condition and inflation.",
        "Spin the wheel and watch for wobble.",
        "Check that the axle nut is secure.",
      ],
    },
    sc_rear_wheel: {
      name: "Rear Wheel",
      description:
        "The rear wheel transfers motor power to the ground on drive-wheel scooters and stabilizes the rear.",
      purpose: "Propels the scooter and stabilizes the rear of the frame.",
      safetyInfo:
        "A misaligned rear wheel can throw the scooter off balance under power. Seek professional inspection if any problem is detected.",
      stepTitles: [
        "Check tire condition and inflation.",
        "Spin the wheel and watch for wobble or misalignment.",
        "Confirm the wheel and motor mount are firmly seated.",
      ],
    },
    sc_brakes: {
      name: "Brake System",
      description:
        "The brake system — disc, drum or electronic — slows the scooter through the lever on the handlebar.",
      purpose: "Helps the scooter slow down and stop.",
      safetyInfo:
        "Brakes are the primary safety system of the scooter. Any suspected fault requires immediate professional inspection before the next ride.",
      stepTitles: [
        "Check visible brake pad or disc condition.",
        "Look for loose or damaged parts.",
        "Pull the brake lever — it should engage smoothly and firmly.",
        "Request professional inspection if something appears damaged.",
      ],
    },
    sc_handlebar: {
      name: "Handlebar & Grips",
      description:
        "The handlebar, grips, throttle and display let the rider steer, accelerate and monitor speed and battery.",
      purpose: "Controls steering direction and rider command inputs.",
      safetyInfo:
        "A slipping handlebar or loose throttle causes sudden loss of control. Tighten and inspect professionally if any movement is detected.",
      stepTitles: [
        "Check that the handlebar is aligned with the front wheel.",
        "Try to twist the handlebar — it should not move.",
        "Check that grips, throttle and display are secure.",
      ],
    },
    sc_battery: {
      name: "Battery & Motor",
      description:
        "The battery stores the energy and the motor converts it into motion; both live in sealed casings on the frame.",
      purpose: "Powers and propels the electric scooter.",
      safetyInfo:
        "A damaged battery casing is a fire and failure risk. Stop using the scooter and have the electrical system checked by a professional.",
      stepTitles: [
        "Check the charge level and connector condition.",
        "Listen for unusual motor noises during a test spin.",
        "Check both casings for cracks, dents or water ingress.",
      ],
    },
    sc_lights: {
      name: "Lights & Bell",
      description:
        "The headlight, taillight and bell make the scooter visible and audible to people around it.",
      purpose: "Keeps the rider visible and able to warn others.",
      safetyInfo:
        "Riding without working lights is risky at night. Replace faulty bulbs or recharge before the next ride.",
      stepTitles: [
        "Test the headlight and taillight.",
        "Test the bell or horn.",
      ],
    },


  },

  hi: {
    front_wheel: {
      name: "आगे का पहिया",
      description:
        "आगे का पहिया सवार के वज़न का एक हिस्सा सहन करता है, सड़क की सतह पर घूमता है और हैंडलबार के साथ मिलकर साइकिल को दिशा देता है।",
      purpose: "दिशा नियंत्रण, संतुलन और आगे की ब्रेकिंग प्रतिक्रिया में सहायक।",
      safetyInfo:
        "ढीला, लरज़ता हुआ या हवा से कम भरा आगे का पहिया दिशा नियंत्रण को सीधे प्रभावित करता है। समस्या मिलने पर सवारी रोक दें और पहिए की पेशेवर जाँच करवाएँ।",
      stepTitles: [
        "टायर की स्थिति और हवा के दबाव की जाँच करें।",
        "पहिया घुमाएँ और लरज़राहट पर ध्यान दें।",
        "जाँचें कि एक्सल नट या क्विक-रिलीज़ कसे हुए हैं।",
      ],
    },
    rear_wheel: {
      name: "पीछे का पहिया",
      description:
        "पीछे का पहिया ड्राइवट्रेन के ज़रिए पेडल की शक्ति ज़मीन तक पहुँचाता है और सवार का अधिकांश वज़न सहन करता है।",
      purpose: "साइकिल को आगे बढ़ाता है और फ्रेम के पिछले हिस्से को स्थिर रखता है।",
      safetyInfo:
        "टेढ़ा या ढीला पीछे का पहिया भार डालने पर चेन को उतरा सकता है। कोई समस्या मिलने पर पेशेवर निरीक्षण करवाएँ।",
      stepTitles: [
        "टायर की स्थिति और हवा के दबाव की जाँच करें।",
        "पहिया घुमाएँ और लरज़राहट पर ध्यान दें।",
        "जाँचें कि पहिया फ्रेम में मज़बूती से लगा है।",
      ],
    },
    brake_system: {
      name: "ब्रेक सिस्टम",
      description:
        "ब्रेक सिस्टम लीवर, केबल और पैड के ज़रिए पहिए के रिम या डिस्क पर दबाव डालता है, जिससे बनने वाला घर्षण साइकिल को धीमा कर देता है।",
      purpose: "साइकिल को धीमा करने और रोकने में सहायक।",
      safetyInfo:
        "ब्रेक साइकिल की प्राथमिक सुरक्षा प्रणाली हैं। किसी भी संदिग्ध खराबी पर अगली सवारी से पहले तुरंत पेशेवर निरीक्षण ज़रूरी है।",
      stepTitles: [
        "दिखाई देने वाले ब्रेक पैड की स्थिति जाँचें।",
        "ढीले या क्षतिग्रस्त हिस्सों को देखें।",
        "जाँचें कि ब्रेक लीवर दबाने पर असामान्य महसूस होता है या नहीं।",
        "कुछ भी क्षतिग्रस्त दिखे तो पेशेवर निरीक्षण करवाएँ।",
      ],
    },
    handlebar: {
      name: "हैंडलबार",
      description:
        "हैंडलबार स्टेम और हेडसेट के ज़रिए आगे के फोर्क से जुड़ता है, जिससे सवार दिशा नियंत्रित कर सकता है, संतुलन बना सकता है और ब्रेक लीवर चला सकता है।",
      purpose: "दिशा नियंत्रण, संतुलन और आगे के नियंत्रणों तक पहुँच को नियंत्रित करता है।",
      safetyInfo:
        "हैंडलबार का फिसलना दिशा नियंत्रण का अचानक नुकसान कर सकता है। इसे कसें और कोई हलचल महसूस हो तो पेशेवर जाँच करवाएँ।",
      stepTitles: [
        "जाँचें कि हैंडलबार आगे के पहिए के सीध में है।",
        "हैंडलबार को घुमाने की कोशिश करें — वह हिलना नहीं चाहिए।",
        "जाँचें कि ग्रिप और लीवर कसे हुए हैं।",
      ],
    },
    seat: {
      name: "सीट",
      description:
        "सीट (काठी) सवार के वज़न को सहन करती है और पेडल चलाने की स्थिति तय करती है। यह सीटपोस्ट पर कसती है, जिसकी ऊँचाई बदली जा सकती है।",
      purpose: "सवार को सहारा देती है और प्रभावी, आरामदायक पेडलिंग स्थिति बनाती है।",
      safetyInfo:
        "बिना कसी सीट सवारी के दौरान झुक सकती है या फिसल सकती है। सवारी से पहले उसे सही ऊँचाई पर दोबारा कसें।",
      stepTitles: [
        "जाँचें कि सीट आपकी सवारी की ऊँचाई पर कसी है।",
        "सीट को घुमाने की कोशिश करें — वह हिलनी नहीं चाहिए।",
      ],
    },
    chain: {
      name: "चेन",
      description:
        "चेन आगे की चेनरिंग्स को पीछे के कैसेट से जोड़ती है और पेडल के हर चक्र की शक्ति को आगे की गति में बदल देती है।",
      purpose: "क्रैंक से पीछे के पहिए तक पेडल की शक्ति पहुँचाती है।",
      safetyInfo:
        "घिसी या क्षतिग्रस्त चेन भार डालने पर टूट सकती है या फँस सकती है। घिसी चेन को तुरंत बदलें और ड्राइवट्रेन की जाँच करवाएँ।",
      stepTitles: [
        "जंग, कड़े लिंक या स्पष्ट क्षति देखें।",
        "चेन की कसावट जाँचें — न बहुत ढीली, न बहुत कसी।",
        "हाथ से पेडल घुमाएँ और घर्राहट की आवाज़ सुनें।",
      ],
    },
    pedals: {
      name: "पेडल",
      description:
        "पेडल वे संपर्क बिंदु हैं जहाँ से पैरों की शक्ति ड्राइवट्रेन में प्रवेश करती है। ये दोनों तरफ़ क्रैंक आर्म में स्क्रू होकर लगते हैं।",
      purpose: "सवार की पैरों की शक्ति को घूर्णन गति में बदलते हैं।",
      safetyInfo:
        "ढीला पेडल क्रैंक आर्म की थ्रेड खराब कर सकता है। पेडल मज़बूती से कसें और असामान्य खिसकाव जाँचें।",
      stepTitles: [
        "जाँचें कि दोनों पेडल घर्राहट के बिना आसानी से घूमते हैं।",
        "पुष्टि करें कि पेडल क्रैंक आर्म में कसे हुए हैं।",
      ],
    },
    // ── MOTORCYCLE template (HI) ──
    mc_front_wheel: {
      name: "आगे का पहिया और फोर्क",
      description:
        "आगे का पहिया और टेलीस्कोपिक फोर्क मोटरसाइकिल के आगे का भार सहन करते हैं, सड़क के झटके सोखते हैं और हैंडलबार के साथ मिलकर दिशा नियंत्रित करते हैं।",
      purpose: "दिशा नियंत्रण, आगे का संतुलन और आगे की ब्रेकिंग प्रतिक्रिया में सहायक।",
      safetyInfo:
        "ढीला आगे का पहिया या फोर्क से तेल रिसाव दिशा और ब्रेकिंग को सीधे प्रभावित करता है। समस्या मिलने पर सवारी रोक दें और पेशेवर निरीक्षण करवाएँ।",
      stepTitles: [
        "टायर की स्थिति और हवा के दबाव की जाँच करें।",
        "पहिया घुमाएँ और लरज़राहट पर ध्यान दें।",
        "फोर्क और एक्सल की कसावट या तेल रिसाव की जाँच करें।",
      ],
    },
    mc_rear_wheel: {
      name: "पीछे का पहिया और ड्राइव",
      description:
        "पीछे का पहिया इंजन की शक्ति ड्राइव के ज़रिए सड़क तक पहुँचाता है और सवार का अधिकांश वज़न सहन करता है।",
      purpose: "मोटरसाइकिल को आगे बढ़ाता है और फ्रेम के पिछले हिस्से को स्थिर रखता है।",
      safetyInfo:
        "टेढ़ा पीछे का पहिया या ढीला ड्राइव भार डालने पर फेल हो सकता है। कोई समस्या मिलने पर पेशेवर निरीक्षण करवाएँ।",
      stepTitles: [
        "टायर की स्थिति और हवा के दबाव की जाँच करें।",
        "पहिया घुमाएँ और लरज़राहट या गलत सीध पर ध्यान दें।",
        "पुष्टि करें कि पहिया मज़बूती से लगा है और ड्राइव की टेंशन सही है।",
      ],
    },
    mc_brakes: {
      name: "ब्रेक सिस्टम",
      description:
        "ब्रेक सिस्टम लीवर, फ्लूइड या केबल और पैड या डिस्क के ज़रिए दोनों पहियों पर मोटरसाइकिल को धीमा करता है।",
      purpose: "मोटरसाइकिल को सुरक्षित रूप से धीमा करने और रोकने में सहायक।",
      safetyInfo:
        "ब्रेक मोटरसाइकिल की प्राथमिक सुरक्षा प्रणाली हैं। किसी भी संदिग्ध खराबी पर अगली सवारी से पहले तुरंत पेशेवर निरीक्षण ज़रूरी है।",
      stepTitles: [
        "दिखाई देने वाले ब्रेक पैड और डिस्क की स्थिति जाँचें।",
        "ब्रेक फ्लूइड लेवल या केबल की स्थिति जाँचें।",
        "दोनों लीवर दबाएँ — वे दृढ़ महसूस होने चाहिए, न कि नरम।",
        "कुछ भी क्षतिग्रस्त दिखे तो पेशेवर निरीक्षण करवाएँ।",
      ],
    },
    mc_handlebar: {
      name: "हैंडलबार और नियंत्रण",
      description:
        "हैंडलबार, लीवर, मिरर और स्विचगियर सवार को दिशा नियंत्रित करने, ब्रेक लगाने, संकेत देने और मोटरसाइकिल पर नज़र रखने देते हैं।",
      purpose: "दिशा नियंत्रण और सवार के निर्देशों को नियंत्रित करता है।",
      safetyInfo:
        "फिसलता हैंडलबार या ढीले नियंत्रण दिशा नियंत्रण का अचानक नुकसान कर सकते हैं। कसें और हलचल महसूस हो तो पेशेवर जाँच करवाएँ।",
      stepTitles: [
        "जाँचें कि हैंडलबार आगे के पहिए के सीध में है।",
        "स्टीयरिंग घुमाएँ — इसमें खिसकाव या अटकाव नहीं होना चाहिए।",
        "जाँचें कि लीवर, मिरर और स्विच कसे हुए हैं।",
      ],
    },
    mc_chain: {
      name: "चेन और स्प्रॉकेट",
      description:
        "ड्राइव चेन गियरबॉक्स से इंजन की शक्ति स्प्रॉकेट के ज़रिए पीछे के पहिए तक पहुँचाती है।",
      purpose: "इंजन की शक्ति पीछे के पहिए तक पहुँचाती है।",
      safetyInfo:
        "घिसी या ढीली चेन भार डालने पर टूट सकती है या उतर सकती है। तुरंत एडजस्ट या बदलें और ड्राइव की जाँच करवाएँ।",
      stepTitles: [
        "जंग, कड़े लिंक या क्षतिग्रस्त दाँत देखें।",
        "सर्विस मैनुअल की सीमा के अनुसार चेन की कसावट जाँचें।",
        "पहिया हाथ से घुमाएँ और घर्राहट की आवाज़ सुनें।",
      ],
    },
    mc_lights: {
      name: "लाइट और हॉर्न",
      description:
        "हेडलाइट, टेललाइट, इंडिकेटर और हॉर्न मोटरसाइकिल को दूसरे राहगीरों को दिखाते और सुनाते हैं।",
      purpose: "सवार को दिखाई देने योग्य रखता है और संकेत देने में सहायक।",
      safetyInfo:
        "लाइट या हॉर्न के बिना सवारी खतरनाक है, खासकर रात में। अगली सवारी से पहले खराब बल्ब या फ्यूज़ बदलें।",
      stepTitles: [
        "हेडलाइट, टेललाइट और दोनों इंडिकेटर चलाकर देखें।",
        "हॉर्न और ब्रेक-लाइट स्विच जाँचें।",
      ],
    },
    mc_tyres: {
      name: "टायर और हवा का दबाव",
      description:
        "दोनों टायर मोटरसाइकिल और सड़क के बीच के एकमात्र संपर्क बिंदु हैं; दबाव और ट्रेड पकड़ और स्थिरता तय करते हैं।",
      purpose: "पकड़, स्थिरता और सुरक्षित हैंडलिंग देता है।",
      safetyInfo:
        "कम दबाव वाले या घिसे टायर पकड़ बहुत कम कर देते हैं। मैनुअल के अनुसार दबाव भरें और घिसे टायर तुरंत बदलें।",
      stepTitles: [
        "ठंडी अवस्था में दोनों टायरों का दबाव जाँचें।",
        "ट्रेड गहराई, दरारें और फँसी वस्तुओं की जाँच करें।",
      ],
    },

    // ── SCOOTER template (HI) ──
    sc_deck: {
      name: "डेक और फ्रेम",
      description:
        "डेक और फ्रेम सवार का वज़न सहन करते हैं, बैटरी को जगह देते हैं और स्कूटर के हर हिस्से को जोड़े रखते हैं।",
      purpose: "स्कूटर की संरचनात्मक नींव — हर हिस्सा इसी पर लगता है।",
      safetyInfo:
        "दरार वाला डेक या अनलॉक फोल्डिंग लैच सवार के नीचे धँस सकता है। स्कूटर बंद कर दें और पेशेवर निरीक्षण करवाएँ।",
      stepTitles: [
        "डेक और फ्रेम में दरारें या झुर्रियाँ देखें।",
        "जाँचें कि फोल्डिंग लैच (हो तो) मज़बूती से लॉक होता है।",
      ],
    },
    sc_front_wheel: {
      name: "आगे का पहिया",
      description:
        "आगे का पहिया सतहों पर लुढ़कता है और हैंडलबार के साथ मिलकर स्कूटर को दिशा देता है।",
      purpose: "दिशा नियंत्रण और आगे का संतुलन सहायक।",
      safetyInfo:
        "ढीला या लरज़ता आगे का पहिया दिशा नियंत्रण को सीधे प्रभावित करता है। समस्या मिलने पर सवारी रोक दें और जाँच करवाएँ।",
      stepTitles: [
        "टायर की स्थिति और हवा के दबाव की जाँच करें।",
        "पहिया घुमाएँ और लरज़राहट पर ध्यान दें।",
        "जाँचें कि एक्सल नट कसा हुआ है।",
      ],
    },
    sc_rear_wheel: {
      name: "पीछे का पहिया",
      description:
        "पीछे का पहिया ड्राइव-व्हील स्कूटर पर मोटर की शक्ति ज़मीन तक पहुँचाता है और पिछले हिस्से को स्थिर रखता है।",
      purpose: "स्कूटर को आगे बढ़ाता है और फ्रेम के पिछले हिस्से को स्थिर रखता है।",
      safetyInfo:
        "टेढ़ा पीछे का पहिया पावर पर स्कूटर को असंतुलित कर सकता है। कोई समस्या मिलने पर पेशेवर निरीक्षण करवाएँ।",
      stepTitles: [
        "टायर की स्थिति और हवा के दबाव की जाँच करें।",
        "पहिया घुमाएँ और लरज़राहट या गलत सीध पर ध्यान दें।",
        "पुष्टि करें कि पहिया और मोटर माउंट मज़बूती से लगे हैं।",
      ],
    },
    sc_brakes: {
      name: "ब्रेक सिस्टम",
      description:
        "ब्रेक सिस्टम — डिस्क, ड्रम या इलेक्ट्रॉनिक — हैंडलबार की लीवर से स्कूटर को धीमा करता है।",
      purpose: "स्कूटर को धीमा करने और रोकने में सहायक।",
      safetyInfo:
        "ब्रेक स्कूटर की प्राथमिक सुरक्षा प्रणाली हैं। किसी भी संदिग्ध खराबी पर अगली सवारी से पहले तुरंत पेशेवर निरीक्षण ज़रूरी है।",
      stepTitles: [
        "दिखाई देने वाले ब्रेक पैड या डिस्क की स्थिति जाँचें।",
        "ढीले या क्षतिग्रस्त हिस्सों को देखें।",
        "ब्रेक लीवर दबाएँ — वह सहज और दृढ़ लगना चाहिए।",
        "कुछ भी क्षतिग्रस्त दिखे तो पेशेवर निरीक्षण करवाएँ।",
      ],
    },
    sc_handlebar: {
      name: "हैंडलबार और ग्रिप",
      description:
        "हैंडलबार, ग्रिप, थ्रॉटल और डिस्प्ले सवार को दिशा नियंत्रित करने, गति देने और स्पीड-बैटरी पर नज़र रखने देते हैं।",
      purpose: "दिशा नियंत्रण और सवार के निर्देशों को नियंत्रित करता है।",
      safetyInfo:
        "फिसलता हैंडलबार या ढीला थ्रॉटल नियंत्रण का अचानक नुकसान कर सकता है। कसें और हलचल महसूस हो तो पेशेवर जाँच करवाएँ।",
      stepTitles: [
        "जाँचें कि हैंडलबार आगे के पहिए के सीध में है।",
        "हैंडलबार को घुमाने की कोशिश करें — वह हिलना नहीं चाहिए।",
        "जाँचें कि ग्रिप, थ्रॉटल और डिस्प्ले कसे हुए हैं।",
      ],
    },
    sc_battery: {
      name: "बैटरी और मोटर",
      description:
        "बैटरी ऊर्जा संग्रहित करती है और मोटर उसे गति में बदलती है; दोनों फ्रेम पर सील केसिंग में लगे होते हैं।",
      purpose: "इलेक्ट्रिक स्कूटर को शक्ति और गति देता है।",
      safetyInfo:
        "क्षतिग्रस्त बैटरी केसिंग आग और खराबी का जोखिम है। स्कूटर बंद कर दें और इलेक्ट्रिकल सिस्टम पेशेवर से जाँचवाएँ।",
      stepTitles: [
        "चार्ज लेवल और कनेक्टर की स्थिति जाँचें।",
        "टेस्ट स्पिन के दौरान मोटर की असामान्य आवाज़ सुनें।",
        "दोनों केसिंग में दरारें, झुर्रियाँ या पानी घुसने की जाँच करें।",
      ],
    },
    sc_lights: {
      name: "लाइट और बेल",
      description:
        "हेडलाइट, टेललाइट और बेल स्कूटर को आसपास के लोगों को दिखाते और सुनाते हैं।",
      purpose: "सवार को दिखाई देने योग्य रखता है और चेतावनी देने में सहायक।",
      safetyInfo:
        "लाइट के बिना रात में सवारी जोखिम भरी है। अगली सवारी से पहले खराब बल्ब बदलें या चार्ज करें।",
      stepTitles: [
        "हेडलाइट और टेललाइट चलाकर देखें।",
        "बेल या हॉर्न जाँचें।",
      ],
    },
  },

};

/**
 * Shared text for user-defined (generic) custom-object parts. Names
 * come from the user; description, purpose, safety info and the four
 * universal step titles are resolved per active language.
 */
export const GENERIC_COMPONENT_TEXT: Record<Lang, GenericComponentText> = {
  en: {
    description:
      "User-defined part of the custom object. The universal inspection checklist applies to every part.",
    purpose: "Structured check of a user-defined part.",
    safetyInfo:
      "Any suspected damage should be inspected by a qualified technician before the object is used again.",
    stepTitles: [
      "Check overall condition — cracks, dents or visible damage.",
      "Check that all fasteners and fittings feel secure.",
      "Check for unusual wear, leaks or corrosion.",
      "Operate the part and listen for unusual noises or movement.",
    ],
  },
  hi: {
    description:
      "कस्टम वस्तु का उपयोगकर्ता-परिभाषित हिस्सा। हर हिस्से पर सार्वभौमिक जाँच सूची लागू होती है।",
    purpose: "उपयोगकर्ता-परिभाषित हिस्से की संरचित जाँच।",
    safetyInfo:
      "किसी भी संदिग्ध क्षति की वस्तु को दोबारा उपयोग में लाने से पहले योग्य तकनीशियन से जाँच करवाएँ।",
    stepTitles: [
      "समग्र स्थिति की जाँच करें — दरारें, झुर्रियाँ या दिखाई देने वाली क्षति।",
      "जाँचें कि सभी फास्टनर और फिटिंग कसे हुए महसूस होते हैं।",
      "असामान्य घिसाव, रिसाव या जंग की जाँच करें।",
      "हिस्से को चलाकर देखें और असामान्य आवाज़ या हलचल पर ध्यान दें।",
    ],
  },
};
