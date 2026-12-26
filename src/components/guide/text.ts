import { ASSISTANT, ASSISTANT_EN } from "@/content/assistant";
import { GUIDE_UI, GUIDE_UI_EN } from "@/content/guideUi";
import { useText } from "@/hooks/useLang";

/** Teks panel Ariya dalam bahasa halamannya: menunya, lalu kotak tanya dan percakapannya. */
export const useGuideText = () => useText(GUIDE_UI, GUIDE_UI_EN);
export const useAssistantText = () => useText(ASSISTANT, ASSISTANT_EN);
