(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 英文小書（2026-12-24）：26 本，一個星期一本，全部是自己寫的故事，用立體書來演。
  // 一頁一兩句短短的英文，只用這個星期為止聽過的字（tests/tots-weeks.test.cjs 會檢查）。看完有三題，聽一句、點一張圖。
  // 一頁：[場景, [一句一句], [紙片]]，紙片：[圖, 左右 x, 前後 z, 多高, { say（點了說什麼）… }]，和 js/stories*.js 一樣。
  // 題目：[問什麼, [對的, 不對, 不對]]，每個選項：[點了說什麼, 圖卡的畫法]
  const B = {};
  const book = (id, t, zh, c, a, quiz) => (B[id] = { id, en: true, g: 0, t, zh, by: "", c, a, quiz });
  const art = (name, bg = "out") => ["art", { name, bg }];
  const TREE = ["deciduous-tree", -2.45, -0.55, 1.95, { sway: 0.012 }],
    PINE = ["evergreen-tree", 2.45, -0.5, 1.8, { sway: 0.012 }];

  // ---------- 1 動物 ----------
  book("w01", "Where Is Cat?", "貓咪在哪裡？", { bg: "#58a657", fg: "#fff3c4", deco: "paw", items: [["deciduous-tree", 330, 486, 300], ["dog", 160, 492, 176], ["cat-face", 336, 300, 96]] }, [
    ["meadow", ["Cat and Dog play.", "One, two, three!"], [TREE, ["dog", -0.7, 0.7, 1.35, { say: "One, two, three!" }], ["cat", 1.35, 0.35, 1.15, { say: "Meow! Bye-bye!", flip: 1 }], ["tulip", 2.4, 0.3, 0.6, { sway: 0.03 }]]],
    ["farm", ["Where is Cat?", "Moo! It's a cow."], [["sheaf-of-rice", -2.3, -0.2, 1.25], ["dog", -1.2, 0.8, 1.1, { say: "Is it Cat?" }], ["cow", 0.95, 0.35, 1.75, { say: "Moo! Moo!" }], ["sheaf-of-rice", 1.9, 0.8, 0.95]]],
    ["farm", ["Where is Cat?", "Oink! It's a pig."], [["dog", -1.5, 0.75, 1.1, { say: "No! It's a pig." }], ["pig", 0.75, 0.55, 1.35, { say: "Oink, oink!" }], ["sheaf-of-rice", 2.2, -0.2, 1.3], ["tulip", 2.2, 0.8, 0.5]]],
    ["meadow", ["Where is Cat?", "Quack! It's a duck."], [PINE, ["dog", -1.55, 0.7, 1.15, { say: "Is it Cat?" }], ["duck", 0.7, 0.7, 1.15, { say: "Quack, quack!" }], ["mushroom", 1.95, 0.75, 0.55]]],
    ["grass", ["Where is Cat?", "Hop, hop! It's a rabbit."], [["tulip", -2.35, 0.2, 0.7, { sway: 0.03 }], ["dog", -1.5, 0.7, 1.15, { say: "No, no, no!" }], ["rabbit", 0.75, 0.7, 1.2, { say: "Hop, hop, hop!" }], ["evergreen-tree", 2.35, -0.45, 1.6]]],
    ["meadow", ["Meow! Look up!", "Cat is in the tree!"], [["deciduous-tree", 0.75, 0, 2.2, { sway: 0.006 }], ["cat-face", 0.75, 0.16, 0.72, { y: 1.15, on: 1, say: "Meow! I'm here!" }], ["dog", -1.45, 0.75, 1.25, { say: "Woof! Cat!" }]]],
    ["meadow", ["Now, where is Dog?"], [["cat", -1.75, 0.8, 1, { say: "Where is Dog?" }], ["dog-face", 0.72, 0.25, 0.85, { say: "Woof! Woof!" }], ["potted-plant", 0.35, 0.6, 1.05, { say: "Shh!" }], ["cow", 2, -0.1, 1.45, { say: "Moo!" }], ["duck", -0.6, 0.85, 0.6, { say: "Quack!" }], ["pig", -2.4, -0.1, 1.1, { say: "Oink!" }]]],
  ], [
    ["Who says moo?", [["The cow says moo!", ["one", { w: "cow" }]], ["That's a pig.", ["one", { w: "pig" }]], ["That's a duck.", ["one", { w: "duck" }]]]],
    ["Where is Cat?", [["Cat is in the tree!", ["place", { w: "cat", at: "in the tree" }]], ["Cat is in the water.", ["place", { w: "cat", at: "in the water" }]], ["Cat is in the box.", ["place", { w: "cat", at: "in the box" }]]]],
    ["Who says quack?", [["The duck says quack!", ["one", { w: "duck" }]], ["That's a rabbit.", ["one", { w: "rabbit" }]], ["That's a cow.", ["one", { w: "cow" }]]]],
  ]);

  // ---------- 2 顏色 ----------
  book("w02", "White Rabbit", "白兔子變顏色", { bg: "#3f86c4", fg: "#fffdf6", deco: "dot", items: [["彩虹", 250, 430, 190], ["兔:white:happy", 250, 496, 270]] }, [
    ["meadow", ["This is Rabbit.", "Rabbit is white."], [TREE, ["兔:white:happy", 0.1, 0.7, 1.6, { say: "Hello! I'm white." }], ["tulip", 1.9, 0.4, 0.75, { sway: 0.03 }], ["tulip", 2.4, 0.1, 0.65, { sway: 0.03 }]]],
    ["meadow", ["Splash! Red!", "Now Rabbit is red."], [["潑:red", 0, 0.82, 0.5, { say: "Red!" }], ["兔:red:shock", 0, 0.7, 1.6, { say: "Oh! I'm red!" }], PINE]],
    ["meadow", ["Splash! Yellow!", "Red and yellow. Now Rabbit is orange!"], [["潑:yellow", 0, 0.82, 0.5, { say: "Yellow!" }], ["兔:orange:shock", 0, 0.7, 1.6, { say: "Wow! I'm orange!" }], ["tangerine", 1.9, 0.6, 0.6, { say: "I'm orange, too!" }]]],
    ["meadow", ["Splash! Blue!", "Orange and blue. Oh, no! Brown!"], [["潑:blue", 0, 0.82, 0.5, { say: "Blue!" }], ["兔:brown:sad", 0, 0.7, 1.6, { say: "Oh, no! I'm brown." }], TREE]],
    ["rain", ["Look! Here comes the rain.", "Drip, drop, drip, drop."], [["兔:brown:happy:lr", 0, 0.7, 1.6, { say: "It's raining!" }], ["mushroom", 1.9, 0.5, 0.8], PINE]],
    ["meadow", ["Rabbit is white!", "And look! A rainbow!"], [["彩虹", 0.2, -0.75, 1.9, { y: 0.3, on: 1, say: "Red, orange, yellow, green, blue, purple!" }], ["兔:white:happy:lr", 0, 0.75, 1.5, { say: "I'm white!" }], ["butterfly", 1.7, 0.3, 0.55, { y: 1.2, bob: 0.1 }]]],
  ], [
    ["Red and yellow. What color is it now?", [["It's orange!", ["one", { w: "@paint-orange" }]], ["That's green.", ["one", { w: "@paint-green" }]], ["That's blue.", ["one", { w: "@paint-blue" }]]]],
    ["Where is the brown rabbit?", [["This is the brown rabbit.", art("兔:brown:sad")], ["This one is red.", art("兔:red:shock")], ["This one is white.", art("兔:white:happy")]]],
    ["What is in the sky?", [["A rainbow!", art("彩虹")], ["That's a kite.", ["one", { w: "kite" }]], ["That's a star.", ["one", { w: "star" }]]]],
  ]);

  // ---------- 3 水果 ----------
  book("w03", "Do You Like Lemons?", "你喜歡檸檬嗎？", { bg: "#f7c93c", fg: "#10302c", deco: "dot", items: [["小熊:happy", 140, 494, 200], ["兔:white:shut", 366, 494, 262], ["lemon", 256, 486, 100]] }, [
    ["meadow", ["Bear has a big bag.", "Rabbit, do you like apples?"], [["小熊:happy", -1.1, 0.65, 1.7, { say: "Hello, Rabbit!" }], ["紙袋果:full", 0.1, 0.8, 1, { say: "Apples and bananas!" }], ["兔:white:smile", 1.5, 0.65, 1.55, { say: "Hello, Bear!" }], TREE]],
    ["meadow", ["No, thank you.", "I don't like apples."], [["小熊:think", -1.3, 0.65, 1.7, { say: "Do you like apples?" }], ["red-apple", -0.1, 0.85, 0.65, { say: "An apple!" }], ["兔:white:think", 1.35, 0.65, 1.55, { say: "No, thank you." }]]],
    ["meadow", ["Do you like bananas?", "No, thank you."], [["小熊:think", -1.3, 0.65, 1.7, { say: "Do you like bananas?" }], ["banana", -0.1, 0.85, 0.7, { say: "A banana!" }], ["兔:white:think", 1.35, 0.65, 1.55, { say: "No, thank you." }], PINE]],
    ["meadow", ["Do you like lemons?", "Mmm... Oh! No, no, no!"], [["小熊:shock", -1.35, 0.65, 1.7, { say: "Oh, no!" }], ["lemon", -0.1, 0.85, 0.65, { say: "A lemon!" }], ["兔:white:shut:lr", 1.3, 0.65, 1.6, { say: "I don't like lemons!" }]]],
    ["meadow", ["Bear is sad.", "Rabbit is sad, too."], [["小熊:sad", -0.85, 0.7, 1.6, { say: "Oh..." }], ["兔:white:sad", 0.85, 0.7, 1.5, { say: "I'm sorry, Bear." }], ["cloud", 0, -0.5, 0.9, { y: 1.5, bob: 0.05 }]]],
    ["meadow", ["Look! What is that?", "It's a big, big watermelon!"], [["小熊:shock:up", -2, 0.6, 1.5, { say: "It's big!" }], ["watermelon", 0.1, 0.55, 1.9, { say: "I'm a watermelon!" }], ["兔:white:shock", 2.05, 0.65, 1.45, { say: "Wow!" }]]],
    ["meadow", ["I like watermelons!", "Me, too! Yum, yum, yum!"], [["watermelon", 0, 0.35, 1.5, { say: "Yum!" }], ["小熊:happy:up", -1.25, 0.75, 1.6, { say: "Yum, yum!" }], ["兔:white:happy:lr", 1.25, 0.75, 1.5, { say: "I like it!" }]], { fx: ["petal"] }],
  ], [
    ["What does Rabbit like?", [["Rabbit likes watermelons!", ["one", { w: "watermelon" }]], ["No. Not apples.", ["one", { w: "apple" }]], ["No. Not bananas.", ["one", { w: "banana" }]]]],
    ["Who has the big bag?", [["Bear has the big bag.", art("小熊:happy")], ["That's Rabbit.", art("兔:white:smile")], ["That's a cow.", ["one", { w: "cow" }]]]],
    ["Rabbit says: Oh! No, no, no! What is it?", [["It's a lemon!", ["one", { w: "lemon" }]], ["That's a watermelon.", ["one", { w: "watermelon" }]], ["That's a peach.", ["one", { w: "peach" }]]]],
  ]);

  // ---------- 4 數字 ----------
  book("w04", "One More Duck", "再來一隻鴨子", { bg: "#2f7f86", fg: "#f7c93c", deco: "wave", items: [["duck", 140, 408, 110], ["duck", 250, 400, 110], ["duck", 360, 408, 110], ["船身", 250, 474, 78]] }, [
    ["sea", ["One duck is in the boat."], [["duck", -0.1, 0.35, 0.8, { y: 0.42, on: 1, say: "One!" }], ["船身", 0, 0.5, 0.75, { bob: 0.03 }]]],
    ["sea", ["Hello! One more duck.", "One, two. Two ducks."], [["duck", -0.65, 0.35, 0.8, { y: 0.42, on: 1, say: "One!" }], ["duck", 0.4, 0.35, 0.8, { y: 0.42, on: 1, say: "Two!" }], ["船身", 0, 0.5, 0.75, { bob: 0.03 }]]],
    ["sea", ["Hello! Hello! Hello!", "Now there are five ducks."], [["duck", -1.15, 0.33, 0.68, { y: 0.42, on: 1, say: "One!" }], ["duck", -0.6, 0.36, 0.68, { y: 0.42, on: 1, say: "Two!" }], ["duck", -0.05, 0.33, 0.68, { y: 0.42, on: 1, say: "Three!" }], ["duck", 0.5, 0.36, 0.68, { y: 0.42, on: 1, say: "Four!" }], ["duck", 1.05, 0.33, 0.68, { y: 0.42, on: 1, say: "Five!" }], ["船身", 0, 0.5, 0.78, { bob: 0.03 }]]],
    ["sea", ["Here comes a cow.", "Can I come, too?"], [["cow", -1.95, 0.3, 1.55, { say: "Can I come, too?", flip: 1 }], ["duck", 0.1, 0.33, 0.6, { y: 0.4, on: 1, say: "Quack?" }], ["duck", 0.62, 0.36, 0.6, { y: 0.4, on: 1, say: "Quack!" }], ["duck", 1.14, 0.33, 0.6, { y: 0.4, on: 1, say: "Quack, quack!" }], ["duck", 1.66, 0.36, 0.6, { y: 0.4, on: 1 }], ["duck", 2.12, 0.33, 0.6, { y: 0.4, on: 1 }], ["船身", 1.1, 0.5, 0.66]]],
    ["sea", ["Oh, no!", "Big cow. Small boat."], [["cow", -0.55, 0.3, 1.5, { y: 0.28, on: 1, say: "Moo?" }], ["duck", 0.55, 0.36, 0.6, { y: 0.62, on: 1, say: "Oh, no!" }], ["duck", 0.95, 0.33, 0.6, { y: 0.74, on: 1, say: "Oh, no!" }], ["duck", 1.35, 0.36, 0.6, { y: 0.86, on: 1, say: "Oh, no!" }], ["船身", 0, 0.5, 0.78, { lean: 0.14, y: 0.05, on: 1 }]]],
    ["sea", ["SPLASH!"], [["cow-face", 0, 0.4, 1.1, { y: 0.05, on: 1, say: "Moo!" }], ["duck", -1.7, 0.62, 0.7, { y: 0.5, on: 1, lean: 0.4, say: "Quack!" }], ["duck", -0.95, 0.3, 0.7, { y: 1.2, on: 1, lean: -0.3, say: "Quack!" }], ["duck", 1, 0.3, 0.7, { y: 1.25, on: 1, lean: 0.3, say: "Quack!" }], ["duck", 1.75, 0.62, 0.7, { y: 0.55, on: 1, lean: -0.4, say: "Quack!" }], ["duck", 0.1, 0.2, 0.7, { y: 1.55, on: 1, say: "Quack!" }], ["droplet", -0.6, 0.6, 0.4, { y: 0.7, on: 1 }], ["droplet", 0.65, 0.6, 0.4, { y: 0.75, on: 1 }]]],
    ["sea", ["One, two, three, four, five ducks can swim.", "And one big, big cow!"], [["duck", -2, 0.5, 0.62, { say: "One!" }], ["duck", -1.4, 0.7, 0.62, { say: "Two!" }], ["duck", -0.8, 0.5, 0.62, { say: "Three!" }], ["duck", 1.35, 0.7, 0.62, { say: "Four!" }], ["duck", 1.95, 0.5, 0.62, { say: "Five!" }], ["cow-face", 0.3, 0.45, 1.15, { y: -0.1, on: 1, say: "Moo! I can swim!" }]]],
  ], [
    ["How many ducks are there?", [["Five ducks!", ["many", { w: "duck", n: 5 }]], ["That's two ducks.", ["many", { w: "duck", n: 2 }]], ["That's three ducks.", ["many", { w: "duck", n: 3 }]]]],
    ["Who is big?", [["The cow is big!", ["one", { w: "cow" }]], ["That's a duck.", ["one", { w: "duck" }]], ["That's a mouse.", ["one", { w: "mouse" }]]]],
    ["Splash! Where is the cow now?", [["The cow is in the water.", ["place", { w: "cow", at: "in the water" }]], ["The cow is in the tree.", ["place", { w: "cow", at: "in the tree" }]], ["The cow is in the box.", ["place", { w: "cow", at: "in the box" }]]]],
  ]);

  // ---------- 5 便利商店開門了 ----------
  book("w05", "Two Red Apples", "兩顆紅蘋果", { bg: "#c4573c", fg: "#fff3c4", deco: "dot", items: [["小熊:happy", 160, 492, 200], ["紙袋果:full", 346, 492, 240]] }, [
    ["street", ["Bear goes to the shop."], [["小熊:happy:up", -0.5, 0.7, 1.6, { say: "Hello! Hello!" }], ["shopping-bags", 0.75, 0.75, 0.75, { say: "A bag!" }], ["tulip", 2.3, 0.4, 0.7]]],
    ["shop", ["Two red apples, please.", "Here you are!"], [["who:老闆:happy:wave,down", 1.15, 0.05, 1.75, { say: "Here you are!" }], ["小熊:smile", -1.25, 0.7, 1.6, { say: "Two red apples, please." }], ["red-apple", 0.05, 0.75, 0.6, { say: "One!" }], ["red-apple", 0.65, 0.75, 0.6, { say: "Two!" }]]],
    ["shop", ["Three yellow lemons, please.", "Here you are!"], [["who:老闆:happy:down,wave", 1.5, 0.05, 1.75, { say: "Here you are!" }], ["小熊:smile:up", -1.45, 0.7, 1.6, { say: "Three yellow lemons, please." }], ["lemon", -0.3, 0.75, 0.58, { say: "One!" }], ["lemon", 0.3, 0.8, 0.58, { say: "Two!" }], ["lemon", 0.9, 0.75, 0.58, { say: "Three!" }]]],
    ["street", ["Oh, no! The bag!", "Stop, apples! Stop, lemons!"], [["小熊:shock:up", -1.5, 0.6, 1.6, { say: "Oh, no! Stop!" }], ["紙袋果:torn", -0.5, 0.75, 0.95, { lean: 0.12 }], ["red-apple", 0.4, 0.8, 0.5], ["lemon", 0.95, 0.65, 0.46], ["red-apple", 1.45, 0.85, 0.5], ["lemon", 1.95, 0.6, 0.46], ["lemon", 2.4, 0.8, 0.46]]],
    ["street", ["Cat has one red apple.", "Dog has one red apple."], [["cat", -1.2, 0.6, 1.25, { say: "Here you are, Bear." }], ["red-apple", -1.95, 0.85, 0.48], ["dog", 0.95, 0.6, 1.35, { say: "Woof! Here you are!" }], ["red-apple", 0.15, 0.85, 0.48], ["小熊:happy", 2.25, 0.5, 1.4, { say: "Thank you!" }]]],
    ["street", ["And Pig? Pig has three lemons.", "Pig! Don't eat the lemons!"], [["pig", 0.3, 0.55, 1.6, { say: "Oink! Oh, no! Lemons!" }], ["lemon", -0.75, 0.85, 0.5], ["lemon", -0.25, 0.92, 0.5], ["lemon", 1.35, 0.85, 0.5], ["小熊:shock", -2, 0.5, 1.5, { say: "Don't eat the lemons!" }]]],
    ["meadow", ["Thank you! Thank you!", "Come and eat apples with me!"], [["小熊:happy:up", 0, 0.6, 1.6, { say: "Thank you!" }], ["cat", -1.45, 0.7, 1.05, { say: "Yum, yum!" }], ["dog", 1.45, 0.7, 1.15, { say: "Woof! Yum!" }], ["pig", 2.35, 0.3, 1.05, { say: "Oink! No lemons, please!" }], ["red-apple", -0.55, 0.92, 0.42], ["red-apple", 0.6, 0.92, 0.42], TREE]],
  ], [
    ["Bear says: Two red apples, please. Which one?", [["Two red apples!", ["many", { w: "apple", n: 2 }]], ["That's three lemons.", ["many", { w: "lemon", n: 3 }]], ["That's four apples.", ["many", { w: "apple", n: 4 }]]]],
    ["Who has three lemons?", [["Pig has three lemons!", ["one", { w: "pig" }]], ["Cat has an apple.", ["one", { w: "cat" }]], ["Dog has an apple.", ["one", { w: "dog" }]]]],
    ["Oh, no! What is it?", [["The bag!", art("紙袋果:torn", "road")], ["That's a hat.", ["one", { w: "hat" }]], ["That's a boat.", ["one", { w: "boat" }]]]],
  ]);

  // ---------- 6 身體 ----------
  book("w06", "The Snowman's Nose", "雪人的鼻子", { bg: "#6fa8d8", fg: "#ffffff", deco: "snow", items: [["雪人:4", 180, 496, 268], ["小兔", 402, 496, 150]] }, [
    ["snow", ["It's a snowman!", "But he can't see."], [["雪人:0", 0.1, 0.55, 1.75, { say: "..." }], ["who:小杉:think", -1.55, 0.7, 1.4, { say: "He has no eyes." }], ["who:小羽:look", 1.7, 0.7, 1.4, { say: "He has no nose." }]]],
    ["snow", ["Two eyes. One, two."], [["雪人:1", 0.1, 0.55, 1.75, { say: "I can see you!" }], ["who:小杉:happy:down,up", -1.5, 0.7, 1.4, { say: "One, two!" }], ["evergreen-tree", 2.35, -0.4, 1.7]]],
    ["snow", ["One nose. And one big mouth."], [["雪人:3", 0.1, 0.55, 1.75, { say: "Hello! I have a nose!" }], ["who:小羽:happy:up,down", 1.65, 0.7, 1.4, { say: "It's a carrot!" }], ["evergreen-tree", -2.3, -0.4, 1.7]]],
    ["snow", ["Two hands.", "Hello, Snowman!"], [["雪人:4", 0, 0.5, 1.75, { say: "Hello! Hello!" }], ["who:小杉:happy:wave,down", -1.7, 0.7, 1.4, { say: "Hello, Snowman!" }], ["who:小羽:happy:down,wave", 1.75, 0.7, 1.4, { say: "Hello!" }]]],
    ["night", ["Good night, Snowman.", "Hop, hop, hop. Who is it?"], [["雪人:4", -0.7, 0.5, 1.7, { say: "Who is it?" }], ["rabbit", 1.5, 0.75, 1.05, { say: "Hop, hop, hop!" }], ["evergreen-tree", 2.4, -0.4, 1.8]], { fx: ["star"] }],
    ["snow", ["Good morning, Snowman.", "Oh, no! Where is your nose?"], [["雪人:5", 0, 0.5, 1.75, { say: "I have no nose!" }], ["who:小杉:shock:up,up", -1.7, 0.7, 1.4, { say: "Where is your nose?" }], ["who:小羽:shock", 1.75, 0.7, 1.4, { say: "Oh, no!" }]]],
    ["snow", ["Rabbit! That is not a carrot.", "That is his nose!"], [["小兔", 0.35, 0.65, 1.6, { say: "Yum! Oh... Sorry!" }], ["雪人:5", -1.6, 0.35, 1.55, { say: "My nose!" }], ["who:小羽:angry", 1.95, 0.6, 1.4, { say: "That's his nose!" }]]],
    ["snow", ["Now Snowman has a banana nose!"], [["雪人:6", 0, 0.5, 1.8, { say: "I like my nose!" }], ["who:小杉:happy", -1.6, 0.7, 1.4, { say: "Ha, ha, ha!" }], ["小兔", 1.65, 0.65, 1.45, { say: "I like carrots. I don't like bananas!" }]], { fx: ["petal"] }],
  ], [
    ["Who has Snowman's nose?", [["Rabbit has his nose!", art("小兔", "snow")], ["That's a dog.", ["one", { w: "dog" }]], ["That's a duck.", ["one", { w: "duck" }]]]],
    ["Now what is Snowman's nose?", [["It's a banana!", ["one", { w: "banana" }]], ["That's an apple.", ["one", { w: "apple" }]], ["That's a carrot.", ["one", { w: "carrot" }]]]],
    ["Snowman has two hands. Which one?", [["This one has two hands.", art("雪人:4", "snow")], ["This one has no hands.", art("雪人:0", "snow")], ["This one has eyes. No hands!", art("雪人:1", "snow")]]],
  ]);

  // ---------- 7 吃的喝的 ----------
  book("w07", "Bear Is Hungry", "小熊肚子餓了", { bg: "#d9822b", fg: "#fff3c4", deco: "dot", items: [["小熊:sad", 150, 492, 200], ["三明治", 350, 492, 300]] }, [
    ["room", ["Bear wants to eat.", "Where is the bread?"], [["小熊:think", -0.6, 0.7, 1.7, { say: "I want to eat!" }], ["空櫃", 1.45, -0.2, 1.75, { say: "Hello! I'm a spider." }]]],
    ["room", ["No bread. No milk. No eggs.", "Bear is sad."], [["空櫃", 1.55, -0.2, 1.75], ["小熊:sad", -0.4, 0.7, 1.7, { say: "No bread. No milk. No eggs." }]]],
    ["room", ["Knock, knock! It's Dog.", "Dog has some bread."], [["door", 2.05, -0.65, 1.85, { say: "Knock, knock!" }], ["dog", 0.95, 0.6, 1.35, { say: "Here you are!" }], ["bread", 0.05, 0.85, 0.6, { say: "Bread!" }], ["小熊:happy", -1.5, 0.65, 1.6, { say: "Thank you, Dog!" }]]],
    ["room", ["Knock, knock! It's Cow.", "Cow has some milk."], [["door", 2.2, -0.65, 1.85, { say: "Knock, knock!" }], ["cow", 0.95, 0.4, 1.6, { say: "Moo! Here you are!" }], ["glass-of-milk", -0.25, 0.85, 0.65, { say: "Milk!" }], ["小熊:happy", -1.7, 0.65, 1.6, { say: "Thank you, Cow!" }]]],
    ["room", ["Knock, knock! It's Mouse.", "Mouse has some cheese."], [["door", 2.05, -0.65, 1.85, { say: "Knock, knock!" }], ["mouse", 1, 0.75, 0.75, { say: "Here you are!" }], ["cheese-wedge", 0.2, 0.85, 0.6, { say: "Cheese!" }], ["小熊:happy:up", -1.4, 0.65, 1.6, { say: "Thank you, Mouse!" }]]],
    ["room", ["Bread and cheese and bread and cheese.", "It's a big, big sandwich!"], [["三明治", 0, 0.45, 1.95, { say: "I'm a big sandwich!" }], ["小熊:shock:up", -1.65, 0.7, 1.5, { say: "Wow! It's big!" }], ["dog", 1.7, 0.6, 1.1, { say: "Woof!" }]]],
    ["room", ["Yum, yum, yum!", "Thank you, everyone!"], [["小熊:happy", -0.55, 0.6, 1.6, { say: "Yum, yum!" }], ["dog", 0.75, 0.65, 1.15, { say: "Yum!" }], ["cow", 2.05, 0.2, 1.5, { say: "Moo! Yum!" }], ["mouse", -1.75, 0.8, 0.6, { say: "I like cheese!" }], ["glass-of-milk", 0.1, 0.92, 0.5]]],
    ["roomnight", ["Now Bear wants to sleep.", "Good night, Bear."], [["床熊", -0.2, 0.45, 1.25, { say: "Good night." }], ["mouse", 1.7, 0.7, 0.6, { say: "Shh!" }], ["crescent-moon", 1.75, -0.7, 0.7, { y: 1.4, on: 1, glow: 1 }]]],
  ], [
    ["Who has some milk?", [["Cow has some milk.", ["one", { w: "cow" }]], ["Dog has some bread.", ["one", { w: "dog" }]], ["Mouse has some cheese.", ["one", { w: "mouse" }]]]],
    ["What does Mouse have?", [["Mouse has some cheese.", ["one", { w: "cheese" }]], ["That's milk.", ["one", { w: "milk" }]], ["That's an egg.", ["one", { w: "egg" }]]]],
    ["Bread and cheese and bread and cheese! What is it?", [["It's a big sandwich!", art("三明治", "room")], ["That's a cake.", ["one", { w: "cake" }]], ["That's a cookie.", ["one", { w: "cookie" }]]]],
  ]);

  // ---------- 8 衣服 ----------
  book("w08", "Too Big!", "太大了！", { bg: "#8d62b8", fg: "#ffe9b0", deco: "snow", items: [["鼠穿:sock", 150, 490, 260], ["coat", 350, 484, 210]] }, [
    ["snow", ["It's cold. It's very cold.", "Mouse has no coat."], [["mouse", 0, 0.75, 1, { say: "I'm cold!" }], ["evergreen-tree", -2.2, -0.4, 1.8], ["evergreen-tree", 2.2, -0.4, 1.5]]],
    ["snow", ["Here is my coat, says Cow.", "Oh! It's too big!"], [["鼠穿:coat", -0.4, 0.6, 1.8, { say: "Help! It's too big!" }], ["cow", 1.8, 0.3, 1.6, { say: "Moo! Sorry!" }]]],
    ["snow", ["Here is my hat, says Horse.", "Oh! Where is Mouse?"], [["鼠穿:hat", -0.5, 0.7, 1.2, { say: "I can't see!" }], ["horse-face", 1.65, 0.35, 1.45, { say: "Where are you, Mouse?" }]]],
    ["snow", ["Here is my shoe, says the girl.", "It's not a shoe. It's a bed!"], [["鼠穿:shoe", -0.5, 0.7, 1.25, { say: "Good night!" }], ["who:小羽:happy:wave,down", 1.6, 0.6, 1.6, { say: "Hello, Mouse!" }]]],
    ["snow", ["Look! A red sock!", "Is it a hat?"], [["襪子", 0.75, 0.75, 1, { say: "I'm a sock!" }], ["mouse", -0.8, 0.8, 0.85, { say: "What is it?", flip: 1 }], ["evergreen-tree", 2.3, -0.4, 1.7]]],
    ["snow", ["No, it's not a hat.", "It's a coat! A good coat for Mouse!"], [["鼠穿:sock", 0, 0.7, 1.5, { say: "I like it!" }], ["cow", 1.9, 0.2, 1.45, { say: "Moo! Good!" }], ["horse-face", -1.9, 0.3, 1.25, { say: "It's good!" }]], { fx: ["petal"] }],
  ], [
    ["What is good for Mouse?", [["A red sock!", art("鼠穿:sock", "snow")], ["No. It's too big!", art("鼠穿:coat", "snow")], ["No. It's a bed!", art("鼠穿:shoe", "snow")]]],
    ["Whose coat is it?", [["It's Cow's coat.", ["one", { w: "cow" }]], ["That's Horse.", ["one", { w: "horse" }]], ["That's a pig.", ["one", { w: "pig" }]]]],
    ["It's cold. Which one?", [["It's cold.", ["weather", { who: "cat", at: "in the snow" }]], ["It's hot here.", ["weather", { who: "cat", at: "in the sun" }]], ["It's a windy day.", ["weather", { who: "dog", at: "in the wind" }]]]],
  ]);

  // ---------- 9 人 ----------
  book("w09", "Who Is at the Door?", "誰在門外？", { bg: "#2b659a", fg: "#ffd98a", deco: "star", items: [["door", 180, 492, 280], ["who:小羽:think", 360, 496, 220]] }, [
    ["room", ["Knock, knock!", "Who is at the door?"], [["door", 1.6, -0.6, 1.95, { say: "Knock, knock!" }], ["who:小羽:think", -0.6, 0.7, 1.6, { say: "Who is it?" }], ["cat", -1.9, 0.6, 0.9, { say: "Meow?" }]]],
    ["room", ["It's Grandma!", "Grandma has a big cake."], [["door", 2.1, -0.65, 1.9], ["who:阿嬤:happy", 1, 0.45, 1.75, { say: "Hello! Hello!" }], ["蛋糕", 0.05, 0.75, 0.8, { say: "A cake!" }], ["who:小羽:happy:up,down", -1.5, 0.7, 1.5, { say: "Hello, Grandma!" }]]],
    ["room", ["Knock, knock! It's Grandpa!", "Grandpa has a blue hat for me."], [["door", 2.1, -0.65, 1.9, { say: "Knock, knock!" }], ["who:阿公:happy:wave,down", 0.95, 0.45, 1.75, { say: "Hello, my girl!" }], ["#hat-blue", 0, 0.8, 0.6, { say: "A blue hat!" }], ["who:小羽:happy", -1.4, 0.7, 1.5, { say: "Hello, Grandpa!" }]]],
    ["room", ["Knock, knock! It's a man and a woman.", "It's Mommy and Daddy!"], [["who:爸爸:happy", 0.55, 0.3, 1.85, { say: "Hello!" }], ["who:媽媽:happy:down,wave", 1.65, 0.4, 1.75, { say: "Hello, baby girl!" }], ["who:小羽:happy:up,up", -1.2, 0.7, 1.5, { say: "Mommy! Daddy!" }], ["baby", 2.45, 0.7, 0.6, { say: "Goo, goo!" }]]],
    ["room", ["Everyone is here.", "Why? Why is everyone here?"], [["who:小羽:think", 0, 0.8, 1.4, { say: "Why?" }], ["who:阿嬤:happy", -1.4, 0.35, 1.6, { say: "Hee, hee!" }], ["who:阿公:happy", -2.2, 0.2, 1.6, { say: "Ho, ho!" }], ["who:爸爸:happy", 1.35, 0.3, 1.7, { say: "One, two, three!" }], ["who:媽媽:happy", 2.2, 0.35, 1.6, { say: "Shh!" }]]],
    ["room", ["Happy birthday!", "Happy birthday to you!"], [["蛋糕", 0, 0.75, 1.05, { say: "Yum!", glow: 1 }], ["who:小羽:happy:up,up", -1.15, 0.6, 1.5, { say: "Thank you!" }], ["who:阿嬤:happy", 1.2, 0.4, 1.6, { say: "I love you!" }], ["#balloon-red", -2.3, 0.1, 0.9, { y: 0.9, bob: 0.06 }], ["#balloon-blue", 2.35, 0.1, 0.9, { y: 1, bob: 0.06 }]], { fx: ["petal"] }],
    ["room", ["Knock, knock!", "It's Dog! Dog has a shoe for you."], [["door", 2.05, -0.65, 1.9, { say: "Knock, knock!" }], ["狗咬:shoe", 0.75, 0.65, 1.35, { say: "Woof! Happy birthday!" }], ["who:小羽:happy", -1.1, 0.7, 1.5, { say: "Ha, ha! Thank you, Dog!" }]]],
  ], [
    ["Who has a big cake?", [["Grandma has a big cake.", art("who:阿嬤:happy", "room")], ["That's Grandpa.", art("who:阿公:happy", "room")], ["That's Daddy.", art("who:爸爸:happy", "room")]]],
    ["What does Dog have?", [["Dog has a shoe!", ["one", { w: "shoe" }]], ["That's a hat.", ["one", { w: "hat" }]], ["That's a cake.", ["one", { w: "cake" }]]]],
    ["Happy birthday! Which one?", [["Happy birthday!", art("蛋糕", "room")], ["That's bread.", ["one", { w: "bread" }]], ["That's a ball.", ["one", { w: "ball" }]]]],
  ]);

  // ---------- 10 去野餐 ----------
  book("w10", "The Picnic", "去野餐", { bg: "#7fb765", fg: "#fffdf6", deco: "dot", items: [["sandwich", 150, 470, 150], ["ant", 270, 490, 80], ["ant", 350, 484, 80], ["shortcake", 370, 440, 130]] }, [
    ["meadow", ["It's a good day.", "Let's go and eat in the sun!"], [["who:小羽:happy:up,down", -0.5, 0.7, 1.5, { say: "Let's go!" }], ["who:阿公:happy", 0.7, 0.55, 1.7, { say: "Let's go!" }], ["who:阿嬤:happy", 1.65, 0.5, 1.65, { say: "What a good day!" }], TREE, ["sun", 1.9, -0.75, 0.8, { y: 1.7, on: 1 }]]],
    ["meadow", ["Grandma has five eggs."], [["who:阿嬤:happy", -1.5, 0.5, 1.7, { say: "Five eggs!" }], ["egg", -0.5, 0.85, 0.45, { say: "One!" }], ["egg", 0.05, 0.75, 0.45, { say: "Two!" }], ["egg", 0.6, 0.85, 0.45, { say: "Three!" }], ["egg", 1.15, 0.75, 0.45, { say: "Four!" }], ["egg", 1.7, 0.85, 0.45, { say: "Five!" }], PINE]],
    ["meadow", ["Grandpa has bread and cheese.", "The girl has a big, big cake!"], [["who:阿公:happy", -1.9, 0.45, 1.65, { say: "Bread and cheese!" }], ["bread", -1.05, 0.8, 0.55], ["cheese-wedge", -0.45, 0.88, 0.5], ["shortcake", 0.65, 0.75, 1, { say: "I'm a cake!" }], ["who:小羽:happy", 1.75, 0.6, 1.45, { say: "I like cake!" }]]],
    ["meadow", ["Look! One small ant.", "Hello, small ant!"], [["ant", 0, 0.85, 0.55, { say: "Hello!" }], ["who:小羽:look", -1.4, 0.65, 1.45, { say: "Hello, ant!" }], ["shortcake", 1.5, 0.6, 0.95]]],
    ["meadow", ["Two ants. Three ants. Four ants...", "Ten ants!"], [["ant", -2, 0.8, 0.42, { say: "One!" }], ["ant", -1.5, 0.6, 0.42, { say: "Two!" }], ["ant", -1, 0.85, 0.42, { say: "Three!" }], ["ant", -0.5, 0.65, 0.42, { say: "Four!" }], ["ant", 0, 0.88, 0.42, { say: "Five!" }], ["ant", 0.5, 0.65, 0.42, { say: "Six!" }], ["ant", 1, 0.88, 0.42, { say: "Seven!" }], ["ant", 1.5, 0.6, 0.42, { say: "Eight!" }], ["ant", 2, 0.85, 0.42, { say: "Nine!" }], ["ant", 2.4, 0.6, 0.42, { say: "Ten!" }]]],
    ["meadow", ["Oh, no! The cake is walking!", "Stop, cake, stop!"], [["shortcake", 0.9, 0.55, 0.95, { y: 0.26, on: 1, bob: 0.03, speed: 6, say: "Bye-bye!" }], ["ant", 0.45, 0.62, 0.34], ["ant", 0.9, 0.68, 0.34], ["ant", 1.35, 0.62, 0.34], ["who:小羽:shock:up,up", -1.3, 0.65, 1.5, { say: "Stop! My cake!" }]]],
    ["meadow", ["Bye-bye, cake.", "Grandma, can I have an egg, please?"], [["who:小羽:happy", -0.7, 0.7, 1.5, { say: "Can I have an egg, please?" }], ["who:阿嬤:happy", 0.7, 0.5, 1.65, { say: "Here you are!" }], ["egg", 0, 0.9, 0.42, { say: "An egg!" }], ["ant", 2.2, 0.75, 0.4, { say: "Thank you for the cake!" }]]],
  ], [
    ["What does Grandma have?", [["Grandma has five eggs.", ["many", { w: "egg", n: 5 }]], ["That's two eggs.", ["many", { w: "egg", n: 2 }]], ["That's three apples.", ["many", { w: "apple", n: 3 }]]]],
    ["Who has the cake now?", [["The ants have the cake!", ["one", { w: "ant" }]], ["That's a cat.", ["one", { w: "cat" }]], ["That's a bird.", ["one", { w: "bird" }]]]],
    ["Grandpa has bread and cheese. Which one?", [["Bread and cheese!", ["tray", { a: "bread", b: "cheese" }]], ["That's cake and milk.", ["tray", { a: "cake", b: "milk" }]], ["That's bread and an egg.", ["tray", { a: "bread", b: "egg" }]]]],
  ]);
  L.TotsBooks = { B, book, art };
})(typeof window !== "undefined" ? window : globalThis);
