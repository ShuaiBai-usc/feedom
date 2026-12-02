// Built-in topic list for Discover. A topic counts as "usual" when its keywords show up in
// the user's own topic chips or in two or more feed titles. Edit freely.
(function () {
  if (globalThis.MNS_TOPICS) return;

  const TOPICS = [
    // Hobbies and making
    { name: "Woodworking", group: "Making", query: "woodworking for beginners", keys: ["woodworking", "carpentry", "lathe", "woodwork"] },
    { name: "Pottery", group: "Making", query: "pottery wheel throwing", keys: ["pottery", "ceramic", "clay"] },
    { name: "Knitting", group: "Making", query: "knitting tutorial", keys: ["knit", "crochet", "yarn"] },
    { name: "Gardening", group: "Making", query: "small space gardening", keys: ["garden", "plant", "seed", "compost"] },
    { name: "Bike repair", group: "Making", query: "bike repair basics", keys: ["bike repair", "bicycle", "cycling"] },
    { name: "Origami", group: "Making", query: "origami step by step", keys: ["origami", "paper folding"] },
    // Science and nature
    { name: "Astronomy", group: "Science", query: "astronomy explained", keys: ["astronomy", "telescope", "galaxy", "planet", "nasa", "space"] },
    { name: "Marine life", group: "Science", query: "deep sea creatures documentary", keys: ["ocean", "marine", "shark", "whale", "reef"] },
    { name: "Geology", group: "Science", query: "geology rocks and minerals", keys: ["geology", "volcano", "mineral", "earthquake"] },
    { name: "Birdwatching", group: "Science", query: "birdwatching for beginners", keys: ["bird", "birding"] },
    { name: "Mycology", group: "Science", query: "mushrooms and fungi", keys: ["mushroom", "fungi", "mycology"] },
    { name: "Math puzzles", group: "Science", query: "math puzzles explained", keys: ["math", "puzzle", "theorem", "numberphile"] },
    // Culture and history
    { name: "Ancient history", group: "Culture", query: "ancient civilizations history", keys: ["ancient", "rome", "egypt", "history"] },
    { name: "Architecture", group: "Culture", query: "architecture design explained", keys: ["architecture", "building design", "architect"] },
    { name: "Jazz", group: "Culture", query: "jazz history and listening guide", keys: ["jazz", "saxophone", "swing"] },
    { name: "Classical music", group: "Culture", query: "classical music for beginners", keys: ["classical", "orchestra", "symphony", "piano concerto"] },
    { name: "Poetry", group: "Culture", query: "poetry readings", keys: ["poem", "poetry", "spoken word"] },
    { name: "Folk dance", group: "Culture", query: "folk dance around the world", keys: ["folk dance", "dance"] },
    { name: "Languages", group: "Culture", query: "learn a new language basics", keys: ["language", "learn spanish", "learn japanese", "linguistics"] },
    // Food
    { name: "Bread baking", group: "Food", query: "sourdough bread baking", keys: ["bread", "sourdough", "baking"] },
    { name: "Street food", group: "Food", query: "street food around the world", keys: ["street food", "food tour"] },
    { name: "Fermentation", group: "Food", query: "fermentation at home", keys: ["ferment", "kimchi", "kombucha", "pickle"] },
    { name: "Tea culture", group: "Food", query: "tea ceremony and tea culture", keys: ["tea", "matcha"] },
    // Sports and outdoors
    { name: "Rock climbing", group: "Outdoors", query: "rock climbing technique", keys: ["climbing", "bouldering"] },
    { name: "Sailing", group: "Outdoors", query: "learn to sail", keys: ["sailing", "sailboat", "yacht"] },
    { name: "Chess", group: "Outdoors", query: "chess strategy explained", keys: ["chess", "gambit", "grandmaster"] },
    { name: "Hiking", group: "Outdoors", query: "scenic hiking trails", keys: ["hiking", "trail", "backpacking"] },
    { name: "Table tennis", group: "Outdoors", query: "table tennis highlights", keys: ["table tennis", "ping pong"] },
    { name: "Skateboarding", group: "Outdoors", query: "skateboarding tricks", keys: ["skate", "skateboard"] },
    // Ideas and society
    { name: "Philosophy", group: "Ideas", query: "philosophy explained simply", keys: ["philosophy", "stoic", "nietzsche", "plato"] },
    { name: "Urban planning", group: "Ideas", query: "urban planning and cities", keys: ["urban", "city planning", "transit"] },
    { name: "Economics", group: "Ideas", query: "economics explained", keys: ["economy", "economics", "inflation", "market"] },
    { name: "Psychology", group: "Ideas", query: "psychology research explained", keys: ["psychology", "brain", "behavior"] },
    { name: "Design history", group: "Ideas", query: "history of graphic design", keys: ["graphic design", "typography", "bauhaus"] },
    // Skills
    { name: "Calligraphy", group: "Skills", query: "calligraphy for beginners", keys: ["calligraphy", "lettering"] },
    { name: "Magic tricks", group: "Skills", query: "magic tricks revealed", keys: ["magic trick", "magician", "card trick"] },
    { name: "Sign language", group: "Skills", query: "learn sign language basics", keys: ["sign language", "asl"] },
    { name: "Home repair", group: "Skills", query: "home repair basics", keys: ["diy", "home repair", "plumbing"] },
    { name: "Photography", group: "Skills", query: "photography composition tips", keys: ["photography", "camera", "lens"] },
    { name: "Drawing", group: "Skills", query: "drawing for beginners", keys: ["drawing", "sketch", "illustration"] }
  ];

  globalThis.MNS_TOPICS = TOPICS;
})();
