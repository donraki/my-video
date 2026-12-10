export const examplePrompts = [
  {
    id: "text-typewriter",
    headline: "Typewriter text",
    icon: "Type",
    prompt: `Generate the text "Hello world" with world in yellow highlighting. Black text, white background. That words should be shown next to each other in the center of the screen.

Animation: Let the words fade in from left to right and then highlight "world" yellow. Mimic a typewriter effect for the text appearance with a blinking cursor at the end of the text.`,
    color: "#fdba74",
  },
  {
    id: "chat-bubbles",
    headline: "Chat messages",
    icon: "MessageCircle",
    prompt: `WhatsApp-style chat bubbles that appear one by one with a bouncy spring animation, alternating between sent and received messages.
Use green for sent messages and gray for received messages. Position them on left and right sides respectively.`,
    color: "#86efac",
  },
  {
    id: "counter",
    headline: "Metric counters",
    icon: "Hash",
    prompt: `Three animated number counters showing Users (10,000), Revenue ($50,000), and Growth (127%) that count up from zero with staggered timing.

Show all metrics at the same time, use this color #fde047. Focus on no overlaps and no flickering. Show the metrics in the center.`,
    color: "#fde047",
  },
  {
    id: "bar-chart",
    headline: "Bar chart",
    icon: "BarChart3",
    prompt: `An animated histogram with the gold price for the following data:
{
  "title": "Gold Price 2024",
  "unit": "USD per troy ounce",
  "data": [
    { "month": "Jan", "price": 2039 },
    { "month": "Feb", "price": 2024 },
    { "month": "Mar", "price": 2160 },
    { "month": "Apr", "price": 2330 },
    { "month": "May", "price": 2327 },
    { "month": "Jun", "price": 2339 },
    { "month": "Jul", "price": 2426 },
    { "month": "Aug", "price": 2503 },
    { "month": "Sep", "price": 2634 },
    { "month": "Oct", "price": 2735 },
    { "month": "Nov", "price": 2672 },
    { "month": "Dec", "price": 2650 }
  ]
}`,
    color: "#a5b4fc",
  },
  {
    id: "doge-dvd",
    headline: "Doge screensaver",
    icon: "Disc",
    prompt: `Create a DVD-Rom Style animation of this image https://i.pinimg.com/600x/ac/82/57/ac8257e1cfc4e63f5c63f3d4869eb7c4.jpg
The graphic moves smoothly across the screen in a straight line, bouncing off the edges of the screen whenever it hits a border. Each time it hits a corner or side, it changes direction, creating a continuous floating, ricocheting motion. The speed is steady, the movement is linear, and the object keeps rotating around the screen endlessly, just like the classic DVD logo screensaver.

Change the color on every bounce, no rotation, Make the animation speed fast.`,
    color: "#f9a8d4",
  },
] as const;


export const arabicExamplePrompts = [
  {
    id: "ar-discount",
    headline: "إعلان خصم 50%",
    icon: "Hash",
    prompt: `اصنع فيديو إعلاني عصري لمتجر إلكتروني بخلفية داكنة أنيقة وتدرجات زرقاء، يظهر في المنتصف رقم كبير "50%" يتصاعد بسرعة من 0 إلى 50 بحركة ارتداد ناعمة، وفوقه عنوان "خصم خاص لفترة محدودة" وتحته زر بارز مكتوب عليه "اطلب الآن" باللغة العربية.`,
    color: "#34d399",
  },
  {
    id: "ar-youtube-intro",
    headline: "مقدمة قناة يوتيوب",
    icon: "Disc",
    prompt: `اصنع مقدمة قناة يوتيوب احترافية بخلفية سوداء عصرية، تظهر دائرة ضوئية زرقاء في المنتصف ينبثق منها اسم القناة "أكاديمية الإبداع" بخط عربي عريض وواضح، وتحتها شريط تقدم أزرق يمتلئ بنعومة مع عبارة "اشترك الآن ليصلك كل جديد".`,
    color: "#38bdf8",
  },
  {
    id: "ar-followers",
    headline: "عدّاد متابعين متحرك",
    icon: "BarChart3",
    prompt: `اصنع فيديو إحصائي احترافي يحتفل بالوصول إلى 100 ألف متابع، يظهر في المنتصف عدّاد أرقام باللون الذهبي يتصاعد بسرعة من 0 إلى 100,000، وفوقه عبارة "شكراً لكم على الدعم" وتحته شريط احتفالي أنيق بخلفية داكنة.`,
    color: "#fbbf24",
  },
  {
    id: "ar-chat",
    headline: "رسائل دردشة عربية",
    icon: "MessageCircle",
    prompt: `اصنع محاكاة محادثة واتساب متحركة باللغة العربية تظهر فيها فقاعات الرسائل بالتتابع بحركة ارتداد ناعمة؛ الرسالة الأولى على اليمين باللون الأخضر "أهلاً! كيف صممت هذا الفيديو؟" والرد على اليسار باللون الرمادي "استخدمت منصة vidcody بالذكاء الاصطناعي في ثوانٍ!".`,
    color: "#c084fc",
  },
] as const;

export type ExamplePrompt = (typeof examplePrompts)[number];
