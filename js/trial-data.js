(function (g) {
  "use strict";
  // 試用的示範內容（tools/trial-data.cjs 產生，請勿手動修改）：只有教材，沒有任何人的名字或紀錄。
  (g.LS = g.LS || {}).TrialData = {
   "courses": [
    {
     "id": "course-trial-sky",
     "document": {
      "schema_version": "1.0",
      "course": {
       "title": "神秘的天空",
       "subject": "自然",
       "grade": "國小五年級（示範）",
       "learning_mode": "B",
       "summary": "示範課程：太陽怎麼移動、八大行星、怎麼找到北極星，一共 6 個概念。",
       "teaching_method": "因果推理、步驟引導、生活例子、解釋為什麼",
       "total_chunks": 6
      },
      "learning_map": [
       {
        "chunk_id": "c01",
        "title": "太陽每天東升西落"
       },
       {
        "chunk_id": "c03",
        "title": "認識太陽高度角"
       },
       {
        "chunk_id": "c15",
        "title": "太陽系八大行星順序"
       },
       {
        "chunk_id": "c16",
        "title": "八大行星的特色"
       },
       {
        "chunk_id": "c21",
        "title": "北極星與星星的視運動"
       },
       {
        "chunk_id": "c22",
        "title": "利用北斗七星找北極星"
       }
      ],
      "chunks": [
       {
        "id": "c01",
        "title": "太陽每天東升西落",
        "core_concept": "太陽每天大約從東方升起，往西方落下。",
        "lesson": "每天早上，太陽會從東方附近升起，到了傍晚，從西方附近落下。這種看起來從東往西移動的現象，稱為太陽的視運動。實際上，主要是因為地球由西向東自轉，讓地面上的我們覺得太陽在移動。注意，太陽並不是每天都從正東方升起、正西方落下。",
        "example": "早上站在操場上，看見太陽出現在東邊。傍晚放學時，太陽已經出現在西邊。",
        "analogy": "坐在向前行駛的車子裡，窗外的景物看起來往後退。太陽的視運動也與觀察者本身的運動有關。",
        "misconceptions": [
         "誤解：太陽每天真的繞地球一圈。更正：每天的太陽視運動主要來自地球自轉。",
         "誤解：太陽一年365天都從正東方升起。更正：日出方位會隨季節改變。"
        ],
        "feynman": {
         "question": "請向三年級的小朋友解釋，為什麼我們每天看到太陽從東邊升起、西邊落下？",
         "pass_criteria": [
          "能說明太陽大約東升西落。",
          "能指出地球自轉是造成太陽每日視運動的主要原因。"
         ]
        },
        "quiz": [
         {
          "id": "q01_1",
          "type": "multiple_choice",
          "question": "一天當中，太陽看起來主要往哪個方向移動？",
          "options": [
           "東往西",
           "西往東",
           "北往南",
           "南往北"
          ],
          "answer": 0,
          "explanation": "太陽的每日視運動大致為東升西落。",
          "hint": "想想早上日出的方向和傍晚日落的方向。"
         },
         {
          "id": "q01_2",
          "type": "true_false",
          "question": "太陽每天看起來由東向西移動，主要與地球自轉有關。",
          "answer": true,
          "explanation": "地球由西向東自轉，使太陽看起來由東向西運行。"
         }
        ],
        "interaction": "請孩子指出教室的東方與西方，再說明早上與傍晚太陽大約會出現在哪一邊。"
       },
       {
        "id": "c03",
        "title": "認識太陽高度角",
        "core_concept": "太陽高度角是太陽方向與地平面之間的夾角。",
        "lesson": "太陽高度角用來表示太陽在天空中的高低程度。以觀測者所在位置為起點，沿著地平面畫一條水平線，再朝太陽方向畫一條線，兩條線形成的夾角就是太陽高度角。角度越大，太陽的位置越高。太陽在地平線附近時，高度角接近0度；太陽剛好在頭頂正上方時，高度角是90度。",
        "example": "同一地點觀測太陽，高度角60度表示太陽的位置比高度角30度時更高。",
        "analogy": "想像用手臂指向太陽。手臂越往上抬，與水平地面的夾角通常越大。",
        "misconceptions": [
         "誤解：太陽高度角是太陽與地面的垂直距離。更正：高度角是角度，不是距離。",
         "誤解：高度角90度代表太陽正在地平線上。更正：90度代表太陽在頭頂正上方。"
        ],
        "feynman": {
         "question": "如果同學不知道什麼是太陽高度角，你會怎麼用地面和太陽方向來解釋？",
         "pass_criteria": [
          "能指出太陽方向和水平地面形成夾角。",
          "能說明角度越大，太陽位置越高。"
         ]
        },
        "quiz": [
         {
          "id": "q03_1",
          "type": "multiple_choice",
          "question": "下列哪個太陽高度角代表太陽的位置最高？",
          "options": [
           "15度",
           "30度",
           "60度",
           "90度"
          ],
          "answer": 3,
          "explanation": "90度表示太陽位於觀測者頭頂正上方。",
          "hint": "想想直角是多少度。"
         },
         {
          "id": "q03_2",
          "type": "true_false",
          "question": "太陽高度角越小，太陽通常越接近地平線。",
          "answer": true,
          "explanation": "高度角代表太陽方向與水平地面的夾角，角度小表示位置低。"
         }
        ],
        "visual": {
         "type": "formula",
         "formula": "太陽高度角＝太陽方向與水平地面的夾角"
        },
        "interaction": "請孩子用手臂模擬30度、60度和90度，再說出哪一個代表太陽最高。"
       },
       {
        "id": "c15",
        "title": "太陽系八大行星順序",
        "core_concept": "太陽系八大行星依距離太陽由近到遠有固定順序。",
        "lesson": "太陽系八大行星依照距離太陽由近到遠，依序為水星、金星、地球、火星、木星、土星、天王星、海王星。前四顆屬於岩石行星，後四顆是體積較大的巨行星。記的時候，先記前四顆，再記後四顆。",
        "example": "地球是距離太陽第三近的行星，火星排第四，木星排第五。海王星是八大行星中距離太陽最遠的。",
        "analogy": "想像太陽是起點，八大行星依序排隊。水星站在第一位，海王星站在第八位。",
        "misconceptions": [
         "誤解：地球是太陽系中心。更正：太陽是太陽系的中心恆星。",
         "誤解：土星比木星更靠近太陽。更正：木星第五，土星第六。"
        ],
        "feynman": {
         "question": "請不看筆記，從太陽開始依序說出八大行星。",
         "pass_criteria": [
          "能完整說出八大行星名稱。",
          "能依正確順序排列。",
          "能指出水星最近、海王星最遠。"
         ]
        },
        "quiz": [
         {
          "id": "q15_1",
          "type": "multiple_choice",
          "question": "下列哪個八大行星順序正確？",
          "options": [
           "水、金、地、火、木、土、天王、海王",
           "金、水、地、木、火、土、海王、天王",
           "水、地、金、火、土、木、天王、海王",
           "水、金、火、地、木、土、海王、天王"
          ],
          "answer": 0,
          "explanation": "八大行星由近到遠依序為水金地火木土天海。",
          "hint": "先記住前四顆岩石行星的順序。"
         },
         {
          "id": "q15_2",
          "type": "multiple_choice",
          "question": "八大行星中，距離太陽最遠的是哪一顆？",
          "options": [
           "土星",
           "天王星",
           "海王星",
           "木星"
          ],
          "answer": 2,
          "explanation": "海王星是八大行星中最外側的一顆。"
         }
        ],
        "interaction": "準備八張行星名稱卡，讓孩子在一分鐘內依照距離太陽遠近排序。"
       },
       {
        "id": "c16",
        "title": "八大行星的特色",
        "core_concept": "每顆行星都有不同的外觀與物理特徵。",
        "lesson": "水星是八大行星中最小且最靠近太陽的。金星表面溫度非常高，可達約480°C。地球具有已知適合生命存在的條件。火星表面因含氧化鐵而呈紅色。木星是體積最大的行星，外觀有明顯條紋。土星以壯觀的行星環聞名。天王星呈藍綠色，具有極寒冷的大氣。海王星位於八大行星最外側，外觀呈藍色。",
        "example": "聽到「表面呈紅色」，可以想到火星；聽到「巨大的行星環」，可以想到土星。",
        "analogy": "就像班上每個人都有不同特徵，辨認行星時，也可以利用外觀及特色來記憶。",
        "misconceptions": [
         "誤解：金星最接近太陽，所以溫度最高。更正：水星距離太陽最近，但金星因濃厚大氣產生強烈溫室效應而更熱。",
         "誤解：只有土星有行星環。更正：其他巨行星也有環，只是土星的環最明顯。",
         "誤解：天王星和海王星是同一顆星。更正：它們是兩顆不同的行星。"
        ],
        "feynman": {
         "question": "請任選四顆行星，說出各自最容易辨認的特色。",
         "pass_criteria": [
          "能正確說出至少四顆行星名稱。",
          "能為每顆行星配對一項正確特色。",
          "不會混淆最近、最大、最熱和最遠等概念。"
         ]
        },
        "quiz": [
         {
          "id": "q16_1",
          "type": "multiple_choice",
          "question": "八大行星中，體積最大的是哪一顆？",
          "options": [
           "地球",
           "木星",
           "土星",
           "海王星"
          ],
          "answer": 1,
          "explanation": "木星是太陽系八大行星中體積最大的。"
         },
         {
          "id": "q16_2",
          "type": "multiple_choice",
          "question": "哪一顆行星因強烈溫室效應而具有非常高的表面溫度？",
          "options": [
           "水星",
           "金星",
           "火星",
           "天王星"
          ],
          "answer": 1,
          "explanation": "金星具有濃厚的二氧化碳大氣，溫室效應使其表面非常炎熱。"
         },
         {
          "id": "q16_3",
          "type": "multiple_choice",
          "question": "哪一顆行星的外觀具有非常明顯的巨大行星環？",
          "options": [
           "地球",
           "火星",
           "土星",
           "水星"
          ],
          "answer": 2,
          "explanation": "土星的行星環是最具代表性的特色。"
         }
        ],
        "interaction": "讓孩子玩行星特色配對遊戲，將紅色表面、巨大條紋、明顯行星環等線索配對正確行星。"
       },
       {
        "id": "c21",
        "title": "北極星與星星的視運動",
        "core_concept": "面向北方長時間觀察，星星看起來會繞著北極星附近旋轉。",
        "lesson": "夜晚恆星的位置看起來會隨時間改變。面向北方天空觀察，許多星星看起來繞著北極星附近逆時針轉動。原因是地球自轉，而不是所有恆星真的在短短一天內繞北極星運行。北極星非常接近北天極，因此在臺灣觀察時，看起來幾乎固定在北方天空。",
        "example": "使用相機長時間曝光拍攝北方天空，會看到星星形成一圈圈弧線，而北極星附近的移動痕跡很小。",
        "analogy": "旋轉的遊樂設施上，越靠近旋轉中心的位置，移動的圓周越小。北極星看起來就接近天空旋轉的中心。",
        "misconceptions": [
         "誤解：星星繞北極星轉一圈，是因為北極星會吸引所有星星。更正：主要是地球自轉造成的視運動。",
         "誤解：北極星完全一動也不動。更正：北極星接近北天極，所以看起來幾乎不動。"
        ],
        "feynman": {
         "question": "為什麼拍攝北方星空時，許多星星會形成圓形軌跡，而北極星附近的軌跡很小？",
         "pass_criteria": [
          "能指出地球自轉造成恆星視運動。",
          "能指出北極星靠近北天極。",
          "能解釋北極星附近看起來移動很少。"
         ]
        },
        "quiz": [
         {
          "id": "q21_1",
          "type": "multiple_choice",
          "question": "面向臺灣北方天空觀察，星星通常看起來繞著哪個位置旋轉？",
          "options": [
           "太陽",
           "北極星附近",
           "月球",
           "金星"
          ],
          "answer": 1,
          "explanation": "北極星位於北天極附近，周圍恆星呈現繞轉的視運動。"
         },
         {
          "id": "q21_2",
          "type": "multiple_choice",
          "question": "臺灣面向北方時，長時間觀察星星的視運動，通常呈現哪種方向？",
          "options": [
           "順時針",
           "逆時針",
           "全部往下直線移動",
           "完全不動"
          ],
          "answer": 1,
          "explanation": "北方恆星的視運動通常呈現繞北天極逆時針旋轉。"
         }
        ],
        "interaction": "利用北方星軌照片，請孩子指出旋轉中心，再說明為什麼北極星可用來辨認北方。"
       },
       {
        "id": "c22",
        "title": "利用北斗七星找北極星",
        "core_concept": "可以利用北斗七星斗口兩顆指極星的連線延長約5倍來尋找北極星。",
        "lesson": "北斗七星是大熊座的一部分，外觀看起來像一把有柄的勺子。先找出斗口外側兩顆星，也就是從斗口底部到開口方向的兩顆指極星，沿著兩星連線朝斗口開口方向延長約5倍，就可以在附近找到北極星。北極星並不特別亮，所以需要其他星星協助辨認。",
        "example": "春季或夏季晚上，若看見北斗七星，可以從斗口兩顆星往外延伸，尋找北方天空的北極星。",
        "analogy": "北斗七星就像天空中的路標，兩顆指極星形成指引北極星的方向箭頭。",
        "misconceptions": [
         "誤解：北斗七星本身就是一個獨立的正式星座。更正：北斗七星是大熊座的一部分。",
         "誤解：北極星是北斗七星中的一顆。更正：北極星屬於小熊座。"
        ],
        "feynman": {
         "question": "請不看筆記，教同學如何利用北斗七星尋找北極星。",
         "pass_criteria": [
          "能認出北斗七星斗口兩顆指極星。",
          "能說明沿連線向斗口開口方向延長。",
          "能指出距離約為兩顆指極星間距的5倍。"
         ]
        },
        "quiz": [
         {
          "id": "q22_1",
          "type": "multiple_choice",
          "question": "利用北斗七星找北極星時，指極星連線約要延長幾倍？",
          "options": [
           "2倍",
           "3倍",
           "5倍",
           "10倍"
          ],
          "answer": 2,
          "explanation": "沿指極星連線延長約5倍，可以找到北極星附近。"
         },
         {
          "id": "q22_2",
          "type": "true_false",
          "question": "北斗七星是大熊座的一部分。",
          "answer": true,
          "explanation": "北斗七星屬於大熊座中的著名星群。"
         }
        ],
        "visual": {
         "type": "steps",
         "items": [
          {
           "label": "找斗形",
           "note": "辨認北斗七星的勺子形狀。"
          },
          {
           "label": "找指極星",
           "note": "找到斗口外側兩顆星。"
          },
          {
           "label": "延長連線",
           "note": "往斗口開口方向延長約5倍。"
          },
          {
           "label": "尋找北極星",
           "note": "在延長線附近辨認北極星。"
          }
         ]
        },
        "interaction": "讓孩子在沒有文字標示的北斗七星圖上畫出指極星連線及延長方向。"
       }
      ]
     }
    },
    {
     "id": "course-trial-land",
     "document": {
      "schema_version": "1.0",
      "course": {
       "title": "土地的利用與變遷",
       "subject": "社會",
       "grade": "國小五年級（示範）",
       "learning_mode": "B",
       "summary": "示範課程：臺灣的地形怎麼來、河川為什麼又短又急、人們怎麼利用土地，一共 6 個概念。",
       "total_chunks": 6
      },
      "learning_map": [
       {
        "chunk_id": "c01",
        "title": "臺灣為什麼有多樣的地形？"
       },
       {
        "chunk_id": "c02",
        "title": "板塊運動如何形成臺灣島？"
       },
       {
        "chunk_id": "c04",
        "title": "臺灣河川為什麼短而急？"
       },
       {
        "chunk_id": "c07",
        "title": "桃園台地為什麼有埤塘？"
       },
       {
        "chunk_id": "c08",
        "title": "臺北盆地如何發展成都市？"
       },
       {
        "chunk_id": "c10",
        "title": "西部海岸為什麼有沙洲與潟湖？"
       }
      ],
      "chunks": [
       {
        "id": "c01",
        "title": "臺灣為什麼有多樣的地形？",
        "core_concept": "不同地形具有不同自然條件，因此適合不同的土地利用方式。",
        "lesson": "臺灣雖然面積不大，卻有許多不同的地形，包括山地、丘陵、台地、盆地、平原，以及海岸地形。\n\n不同地形的高度、坡度和水源條件不一樣，人們就會依照當地環境選擇生活與經濟活動。\n\n例如，地勢平坦的平原適合耕作；地勢陡峭的山地不容易興建大型建築，卻有豐富森林資源。\n\n記住：看到地形名稱，要能說明地形特色，以及人們如何利用。",
        "example": "屏東平原地勢平坦、水源充足，適合種植農作物；宜蘭太平山有豐富森林資源，早期曾發展林木採伐。",
        "analogy": "就像不同形狀的積木適合不同位置，土地也會因為地形條件不同，而有不同用途。",
        "misconceptions": [
         "誤解：臺灣土地都適合蓋房子。更正：陡峭山坡、容易淹水的低地等，都需要考慮安全和環境條件。",
         "誤解：土地利用只由人們的喜好決定。更正：地形、水源、氣候與交通條件都會影響土地利用。"
        ],
        "feynman": {
         "question": "請用自己的話向三年級學生解釋，為什麼臺灣不同地方會發展出不同的土地利用方式？",
         "pass_criteria": [
          "能說明不同地形具有不同自然條件。",
          "能舉出至少兩種地形與對應的土地利用例子。",
          "能解釋自然環境如何影響人們的選擇。"
         ]
        },
        "quiz": [
         {
          "id": "q001",
          "type": "multiple_choice",
          "question": "下列哪一種地形通常最適合發展大面積農田？",
          "options": [
           "山地",
           "平原",
           "陡峭海崖",
           "崎嶇丘陵"
          ],
          "answer": 1,
          "explanation": "平原地勢平坦，通常比較容易開墾與進行農業活動。",
          "hint": "想想農業機械在哪一種地形最容易操作。"
         },
         {
          "id": "q002",
          "type": "true_false",
          "question": "臺灣不同地區的土地利用方式，會受到地形與自然資源影響。",
          "answer": true,
          "explanation": "地形、水源與自然資源會影響人們選擇農業、林業、居住或觀光等活動。"
         },
         {
          "id": "q003",
          "type": "short_answer",
          "question": "請舉出兩種臺灣地形，並說明各自適合的土地利用方式。",
          "answer": "例如：平原適合耕作；山地可發展森林保育與生態旅遊。",
          "explanation": "答案需能合理連結地形特色與土地利用方式。"
         }
        ],
        "interaction": "請學生觀察一張臺灣地形圖，找出山地、丘陵、台地、盆地和平原的位置，並說出其中兩種地形的特色。"
       },
       {
        "id": "c02",
        "title": "板塊運動如何形成臺灣島？",
        "core_concept": "臺灣島是菲律賓海板塊與歐亞板塊長期擠壓碰撞形成的。",
        "lesson": "臺灣位在菲律賓海板塊與歐亞板塊的交界處。\n\n大約600萬年前，兩個板塊長期擠壓，讓臺灣島逐漸浮出海面，形成陸地與山脈。\n\n板塊運動到今天仍在持續，因此臺灣容易發生地震，山脈也持續受到擠壓與抬升。\n\n記住因果順序：板塊碰撞→地層受到擠壓→土地隆起→形成臺灣島與山脈。",
        "example": "中央山脈與海岸山脈的形成，都受到板塊運動影響。",
        "analogy": "想像把桌上的一塊軟布從兩側往中間推，布會逐漸隆起。板塊擠壓也會使地層隆起，但真正的地質過程更加複雜。",
        "misconceptions": [
         "誤解：臺灣是火山一次噴發形成的島嶼。更正：臺灣島主要受到板塊碰撞與地殼隆起影響。",
         "誤解：板塊現在已經停止移動。更正：板塊仍持續運動，因此臺灣仍有地震活動。"
        ],
        "feynman": {
         "question": "如果同學問你臺灣島是怎麼形成的，你會如何解釋？",
         "pass_criteria": [
          "能說出菲律賓海板塊與歐亞板塊。",
          "能說明板塊擠壓造成土地隆起。",
          "能解釋板塊運動與臺灣地震頻繁的關係。"
         ]
        },
        "visual": {
         "type": "steps",
         "items": [
          {
           "label": "兩個板塊移動",
           "note": "菲律賓海板塊與歐亞板塊相互擠壓"
          },
          {
           "label": "地層受到擠壓",
           "note": "地殼逐漸變形並隆起"
          },
          {
           "label": "形成陸地山脈",
           "note": "臺灣島逐漸浮出海面"
          }
         ]
        },
        "quiz": [
         {
          "id": "q004",
          "type": "multiple_choice",
          "question": "臺灣島主要受到哪兩個板塊擠壓而形成？",
          "options": [
           "太平洋板塊與南極板塊",
           "歐亞板塊與非洲板塊",
           "菲律賓海板塊與歐亞板塊",
           "印度板塊與太平洋板塊"
          ],
          "answer": 2,
          "explanation": "臺灣位於菲律賓海板塊與歐亞板塊交界。",
          "hint": "想想臺灣東邊和西邊各是哪一個板塊。"
         },
         {
          "id": "q005",
          "type": "true_false",
          "question": "臺灣大約600萬年前開始因板塊擠壓而逐漸隆起。",
          "answer": true,
          "explanation": "大約600萬年前，板塊擠壓讓臺灣島逐漸浮出海面。"
         },
         {
          "id": "q006",
          "type": "short_answer",
          "question": "為什麼臺灣經常發生地震？",
          "answer": "因為臺灣位於菲律賓海板塊與歐亞板塊交界，板塊持續運動與擠壓。",
          "explanation": "要能連結板塊運動和地震發生的原因。"
         }
        ],
        "interaction": "用雙手從左右兩側輕推一條毛巾，觀察中間隆起的現象，再請學生解釋與臺灣山脈形成的相似處。"
       },
       {
        "id": "c04",
        "title": "臺灣河川為什麼短而急？",
        "core_concept": "臺灣山地多、島嶼狹長，使河川具有坡度大、長度較短的特色。",
        "lesson": "臺灣的河川大多發源於山地，沿著上游、中游與下游流向大海。\n\n由於臺灣島狹長，山地與海岸之間的距離相對較短，許多河川的長度不長。\n\n山區地勢高、落差大，讓河水流動速度較快。這也是臺灣許多河川水資源不容易蓄存的原因之一。\n\n主要河川包括淡水河、濁水溪與高屏溪。",
        "example": "河川上游通常位於山地，中游可能經過丘陵或台地，下游則可能流經盆地或平原，最後進入大海。",
        "analogy": "同樣倒一杯水，傾斜較大的滑板會讓水流得更快；地勢落差大的河道，也容易形成較急的水流。",
        "misconceptions": [
         "誤解：臺灣河川短，所以水一定很少。更正：河川長短不等於水量大小，水量還受到降雨等因素影響。",
         "誤解：臺灣河川都很平緩。更正：許多河川上游坡度大，水流速度快。"
        ],
        "feynman": {
         "question": "請解釋臺灣河川為什麼多半具有坡度大、長度短的特色。",
         "pass_criteria": [
          "能指出臺灣島狹長且山地多。",
          "能說明地勢落差與河流速度的關係。",
          "能說出河川從上游流向下游與大海的過程。"
         ]
        },
        "visual": {
         "type": "steps",
         "items": [
          {
           "label": "河川上游",
           "note": "多位於山地，坡度較大"
          },
          {
           "label": "河川中游",
           "note": "流經丘陵、台地等地形"
          },
          {
           "label": "河川下游",
           "note": "流經盆地或平原，最後入海"
          }
         ]
        },
        "quiz": [
         {
          "id": "q010",
          "type": "multiple_choice",
          "question": "臺灣許多河川坡度大、長度短，最主要與哪一項條件有關？",
          "options": [
           "臺灣沒有高山",
           "臺灣島狹長而且山地多",
           "臺灣全部都是平原",
           "臺灣沒有降雨"
          ],
          "answer": 1,
          "explanation": "臺灣山地多、島嶼狹長，使河川具有較大的高度落差與較短的流路。",
          "hint": "請從島嶼形狀和地形高度思考。"
         },
         {
          "id": "q011",
          "type": "true_false",
          "question": "淡水河、濁水溪與高屏溪都是臺灣的主要河川。",
          "answer": true,
          "explanation": "這三條都是臺灣的主要河川。"
         },
         {
          "id": "q012",
          "type": "short_answer",
          "question": "為什麼臺灣許多河川的水資源不容易蓄存？",
          "answer": "因為地形坡度大、河川較短，河水容易快速流向下游及海洋。",
          "explanation": "重點是地形落差與河水流動速度之間的關係。"
         }
        ],
        "interaction": "請學生看臺灣河川圖，用手指沿著河流從山地移動到海洋，說出上游、中游、下游可能經過的地形。"
       },
       {
        "id": "c07",
        "title": "桃園台地為什麼有埤塘？",
        "core_concept": "桃園台地早期透過埤塘儲存雨水，解決農業灌溉需求。",
        "lesson": "台地是地勢較高、頂部相對平坦的地形。\n\n桃園台地因為地勢較高，取水較不容易。早期居民為了農業灌溉，挖掘埤塘，將雨水儲存起來。\n\n後來工商業發展、人口增加，部分埤塘被填平，改建為工業區或住宅區。\n\n也有一些埤塘被保留下來，成為生態公園。\n\n記住：自然條件影響設施，社會需求影響土地用途。",
        "example": "桃園台地早期挖埤塘儲水灌溉，後來部分埤塘轉為都市用地，部分則保留為生態空間。",
        "analogy": "埤塘像一個大型儲水桶，先把雨水存起來，等農作物需要水時再使用。",
        "misconceptions": [
         "誤解：埤塘主要是為了讓居民游泳而建造。更正：桃園台地早期埤塘的重要用途是儲水灌溉。",
         "誤解：所有埤塘都被填平。更正：仍有部分埤塘被保留並轉為生態公園。"
        ],
        "feynman": {
         "question": "請解釋桃園台地為什麼需要埤塘，以及埤塘後來有哪些變化。",
         "pass_criteria": [
          "能指出台地地勢較高、取水不易。",
          "能說明埤塘儲存雨水供灌溉。",
          "能舉出埤塘被填平或保留為生態公園的變化。"
         ]
        },
        "visual": {
         "type": "steps",
         "items": [
          {
           "label": "早期需求",
           "note": "台地取水較不容易"
          },
          {
           "label": "居民做法",
           "note": "挖掘埤塘儲存雨水"
          },
          {
           "label": "發展變化",
           "note": "部分埤塘填平改為其他用途"
          },
          {
           "label": "保育利用",
           "note": "部分埤塘保留為生態公園"
          }
         ]
        },
        "quiz": [
         {
          "id": "q019",
          "type": "multiple_choice",
          "question": "桃園台地早期居民挖掘埤塘的主要目的是什麼？",
          "options": [
           "開採礦產",
           "儲水灌溉",
           "興建港口",
           "防止地震"
          ],
          "answer": 1,
          "explanation": "埤塘可以儲存雨水，供農業灌溉使用。",
          "hint": "想想農作物需要水，卻不容易取水時可以怎麼做。"
         },
         {
          "id": "q020",
          "type": "true_false",
          "question": "桃園台地部分埤塘因工商業發展而被填平。",
          "answer": true,
          "explanation": "工業區和住宅區等土地需求，使部分埤塘用途發生改變。"
         },
         {
          "id": "q021",
          "type": "short_answer",
          "question": "為什麼有些桃園埤塘會保留下來成為生態公園？",
          "answer": "因為人們逐漸重視生態保育，部分埤塘可以提供自然棲地與休憩空間。",
          "explanation": "說明土地使用可能由農業需求轉向生態保育。"
         }
        ],
        "interaction": "請學生想像自己是早期桃園農民，說明沒有方便的灌溉水源時，會如何利用埤塘解決問題。"
       },
       {
        "id": "c08",
        "title": "臺北盆地如何發展成都市？",
        "core_concept": "臺北盆地利用河川交通與平坦土地發展商業，逐漸形成都市。",
        "lesson": "盆地是四周較高、中間較低平的地形。\n\n淡水河流域流經臺北盆地，早期具有航運功能。人們沿河岸開墾、交易商品，逐漸形成市街。\n\n隨著人口增加、交通發展，臺北盆地逐漸都市化，汽機車數量增加，也出現交通與環境汙染問題。\n\n政府後來興建捷運等大眾運輸系統，改善交通壅塞與環境問題。\n\n因果關係：河運便利→人口與商業聚集→都市發展→交通環境問題→改善措施。",
        "example": "淡水河早期促進臺北盆地的航運與商業發展，後來臺北逐漸發展成大都市。",
        "analogy": "河川像早期的交通道路，方便人與貨物移動，讓沿岸聚集更多商店和居民。",
        "misconceptions": [
         "誤解：臺北盆地從一開始就是大都市。更正：早期先利用河川交通與農業、商業活動逐漸發展。",
         "誤解：都市發展只會帶來好處。更正：都市也可能面臨交通壅塞與環境汙染。"
        ],
        "feynman": {
         "question": "為什麼淡水河對臺北盆地早期的發展很重要？",
         "pass_criteria": [
          "能說明淡水河早期提供交通運輸功能。",
          "能解釋河運如何促進商業與人口聚集。",
          "能指出都市發展後出現的至少一項問題。"
         ]
        },
        "quiz": [
         {
          "id": "q022",
          "type": "multiple_choice",
          "question": "臺北盆地早期商業發展與哪一條河流關係密切？",
          "options": [
           "高屏溪",
           "濁水溪",
           "淡水河",
           "秀姑巒溪"
          ],
          "answer": 2,
          "explanation": "淡水河早期提供航運功能，促進臺北盆地商業發展。",
          "hint": "這條河流的名稱也和臺北附近一個著名地區相同。"
         },
         {
          "id": "q023",
          "type": "true_false",
          "question": "興建捷運等大眾運輸系統，有助於改善都市交通問題。",
          "answer": true,
          "explanation": "大眾運輸可提供更多交通選擇，減少部分道路壅塞問題。"
         },
         {
          "id": "q024",
          "type": "short_answer",
          "question": "請依照順序說明臺北盆地從河岸聚落發展成都市的過程。",
          "answer": "河川方便運輸與交易，人口和商業逐漸聚集，形成市街，後來發展成都市。",
          "explanation": "必須將河川交通和都市發展建立因果關係。"
         }
        ],
        "interaction": "請學生比較臺北盆地早期河運與現代捷運的功能，說明不同時代交通工具如何影響城市發展。"
       },
       {
        "id": "c10",
        "title": "西部海岸為什麼有沙洲與潟湖？",
        "core_concept": "河川在出海口附近堆積泥沙，形成西部常見的沙洲與潟湖地形。",
        "lesson": "臺灣西部地形較平緩，許多河川將上游的泥沙帶往下游與出海口。\n\n當河水流入海洋，泥沙受到水流與海浪等作用影響，逐漸堆積，形成沙灘、沙洲等地形。\n\n部分沙洲與海岸之間形成被沙洲隔開的水域，稱為潟湖。\n\n因此，西部海岸可以看到許多由泥沙堆積形成的特殊地形。",
        "example": "臺南七股沿海可以看到沙洲、潟湖等地形景觀。",
        "analogy": "把混著沙子的水倒進容器，水流速度變慢時，沙粒容易逐漸沉積。河川泥沙在海岸也可能發生堆積。",
        "misconceptions": [
         "誤解：沙洲都是人工填海形成的。更正：許多沙洲是泥沙受到河流與海浪作用後自然堆積形成。",
         "誤解：潟湖和一般完全開放的海面相同。更正：潟湖通常受到沙洲等地形與外海部分隔開。"
        ],
        "feynman": {
         "question": "請解釋河川泥沙如何在西部海岸形成沙洲與潟湖。",
         "pass_criteria": [
          "能說出河川將泥沙帶往出海口。",
          "能說明泥沙逐漸堆積形成沙洲。",
          "能說明潟湖是部分受到沙洲隔開的水域。"
         ]
        },
        "visual": {
         "type": "steps",
         "items": [
          {
           "label": "泥沙被沖刷",
           "note": "山區岩石土壤受侵蝕"
          },
          {
           "label": "河川搬運",
           "note": "泥沙隨河水流向出海口"
          },
          {
           "label": "海岸堆積",
           "note": "形成沙洲等地形"
          },
          {
           "label": "形成潟湖",
           "note": "沙洲與海岸之間出現水域"
          }
         ]
        },
        "quiz": [
         {
          "id": "q028",
          "type": "multiple_choice",
          "question": "臺灣西部海岸的沙洲主要與哪一種作用有關？",
          "options": [
           "冰河侵蝕",
           "河流與海浪造成的泥沙堆積",
           "火山噴發",
           "地下水抽取"
          ],
          "answer": 1,
          "explanation": "河川將泥沙帶往海岸，再受到水流與海浪影響，逐漸形成堆積地形。",
          "hint": "想想河川從山區帶下來的泥沙最後去了哪裡。"
         },
         {
          "id": "q029",
          "type": "true_false",
          "question": "潟湖是常見於部分沙洲與陸地之間的水域。",
          "answer": true,
          "explanation": "潟湖常因沙洲等地形與外海部分隔開而形成。"
         },
         {
          "id": "q030",
          "type": "short_answer",
          "question": "為什麼臺灣西部海岸容易出現沙洲等堆積地形？",
          "answer": "因為河川將泥沙帶往西部海岸，泥沙在海浪與水流作用下逐漸堆積。",
          "explanation": "要能說出河川搬運與泥沙堆積的關係。"
         }
        ],
        "interaction": "請學生使用沙子與水的示意圖，畫出陸地、沙洲和潟湖，並用箭頭標示泥沙可能的搬運方向。"
       }
      ]
     }
    }
   ],
   "sets": [
    {
     "id": "vset-trial-jobs",
     "document": {
      "schema_version": "vocab-1.0",
      "set": {
       "title": "職業單字（示範）",
       "grade": "示範",
       "level": "A"
      },
      "words": [
       {
        "id": "w1",
        "word": "pilot",
        "pos": "n.",
        "zh": "飛行員",
        "definition": "a person who flies an airplane",
        "example": "The pilot flies the airplane high above the clouds.",
        "example_zh": "飛行員駕駛飛機飛在雲層上方。",
        "distractors": [
         {
          "word": "driver",
          "zh": "司機",
          "definition": "a person who drives a car or bus"
         },
         {
          "word": "sailor",
          "zh": "水手",
          "definition": "a person who works on a boat at sea"
         },
         {
          "word": "farmer",
          "zh": "農夫",
          "definition": "a person who grows food or keeps farm animals"
         }
        ]
       },
       {
        "id": "w2",
        "word": "zookeeper",
        "pos": "n.",
        "zh": "動物園管理員",
        "definition": "a person who feeds and takes care of animals at a zoo",
        "example": "The zookeeper feeds the lions and cleans their home at the zoo every morning.",
        "example_zh": "動物園管理員每天早上餵獅子，並清理牠們的住處。",
        "distractors": [
         {
          "word": "farmer",
          "zh": "農夫",
          "definition": "a person who grows food and keeps animals on a farm"
         },
         {
          "word": "fisherman",
          "zh": "漁夫",
          "definition": "a person who catches fish in rivers or the sea"
         },
         {
          "word": "dog trainer",
          "zh": "訓犬師",
          "definition": "a person who teaches dogs to do things"
         }
        ]
       },
       {
        "id": "w3",
        "word": "astronomer",
        "pos": "n.",
        "zh": "天文學家",
        "definition": "a person who looks at stars and planets to learn about them",
        "example": "The astronomer uses a big telescope to study stars and planets at night.",
        "example_zh": "天文學家在夜晚使用大型望遠鏡研究星星和行星。",
        "distractors": [
         {
          "word": "firefighter",
          "zh": "消防員",
          "definition": "a person whose job is to stop fires and help people"
         },
         {
          "word": "pilot",
          "zh": "飛行員",
          "definition": "a person who flies airplanes from one place to another"
         },
         {
          "word": "sailor",
          "zh": "水手",
          "definition": "a person who works on ships that travel across water"
         }
        ]
       },
       {
        "id": "w4",
        "word": "baseball player",
        "pos": "n.",
        "zh": "棒球選手",
        "definition": "a person who plays a team game with a bat and ball",
        "example": "The baseball player hit the ball with a bat and ran to first base.",
        "example_zh": "棒球選手用球棒擊球後跑向一壘。",
        "distractors": [
         {
          "word": "basketball player",
          "zh": "籃球選手",
          "definition": "a person who throws a ball into a high basket"
         },
         {
          "word": "football player",
          "zh": "足球選手",
          "definition": "a person who kicks a ball to score goals"
         },
         {
          "word": "tennis player",
          "zh": "網球選手",
          "definition": "a person who plays a sport hitting a ball over a net with a racket"
         }
        ]
       },
       {
        "id": "w5",
        "word": "veterinarian",
        "pos": "n.",
        "zh": "獸醫",
        "definition": "an animal doctor who helps sick or hurt animals",
        "example": "The veterinarian checked my sick dog and gave it medicine at the animal hospital.",
        "example_zh": "獸醫在動物醫院檢查我生病的狗，並給牠藥物。",
        "distractors": [
         {
          "word": "police officer",
          "zh": "警察",
          "definition": "a person whose job is to keep people safe and catch people who break the law"
         },
         {
          "word": "nurse",
          "zh": "護理師",
          "definition": "a person who helps sick people in a hospital"
         },
         {
          "word": "teacher",
          "zh": "老師",
          "definition": "a person who helps children learn at school"
         }
        ]
       },
       {
        "id": "w6",
        "word": "mechanic",
        "pos": "n.",
        "zh": "機械修理師；技工",
        "definition": "a person who fixes cars and other machines",
        "example": "The mechanic fixed our car when its engine stopped working.",
        "example_zh": "當我們的汽車引擎故障時，技工修好了它。",
        "distractors": [
         {
          "word": "hairdresser",
          "zh": "美髮師",
          "definition": "a person who cuts and styles hair"
         },
         {
          "word": "painter",
          "zh": "油漆工",
          "definition": "a person who puts paint on walls or houses"
         },
         {
          "word": "builder",
          "zh": "建築工人",
          "definition": "a person who makes houses and other buildings"
         }
        ]
       },
       {
        "id": "w7",
        "word": "salesclerk",
        "pos": "n.",
        "zh": "店員；售貨員",
        "definition": "a person who helps people buy things in a shop",
        "example": "The salesclerk helped me find my shoe size and took my money at the shoe store.",
        "example_zh": "鞋店店員幫我找到合適的鞋子尺寸，並收了我的錢。",
        "distractors": [
         {
          "word": "photographer",
          "zh": "攝影師",
          "definition": "a person whose job is to take pictures with a camera"
         },
         {
          "word": "waiter",
          "zh": "男服務生",
          "definition": "a person who brings food to people in a restaurant"
         },
         {
          "word": "customer",
          "zh": "顧客",
          "definition": "a person who buys things or services from a shop or company"
         }
        ]
       },
       {
        "id": "w8",
        "word": "factory worker",
        "pos": "n.",
        "zh": "工廠工人",
        "definition": "a person who makes things in a large building with machines",
        "example": "The factory worker uses big machines to make toys all day.",
        "example_zh": "工廠工人整天使用大型機器製作玩具。",
        "distractors": [
         {
          "word": "office worker",
          "zh": "辦公室職員",
          "definition": "a person who works at a desk in an office, often using a computer"
         },
         {
          "word": "farm worker",
          "zh": "農場工人",
          "definition": "a person who grows plants or takes care of farm animals"
         },
         {
          "word": "construction worker",
          "zh": "營建工人",
          "definition": "a person who helps build houses, roads, and other buildings"
         }
        ]
       },
       {
        "id": "w9",
        "word": "photographer",
        "pos": "n.",
        "zh": "攝影師",
        "definition": "a person who takes pictures with a camera",
        "example": "The photographer used her camera to take beautiful pictures at the wedding.",
        "example_zh": "攝影師在婚禮上使用相機拍下美麗的照片。",
        "distractors": [
         {
          "word": "painter",
          "zh": "畫家",
          "definition": "a person who makes pictures with paint and brushes"
         },
         {
          "word": "writer",
          "zh": "作家",
          "definition": "a person who writes stories or books"
         },
         {
          "word": "singer",
          "zh": "歌手",
          "definition": "a person who sings songs for other people"
         }
        ]
       },
       {
        "id": "w10",
        "word": "baker",
        "pos": "n.",
        "zh": "麵包師傅",
        "definition": "a person who makes bread and cakes",
        "example": "The baker makes fresh bread and cakes in the bakery every morning.",
        "example_zh": "麵包師傅每天早上在麵包店製作新鮮的麵包和蛋糕。",
        "distractors": [
         {
          "word": "butcher",
          "zh": "肉販",
          "definition": "a person who cuts meat and sells it in a shop"
         },
         {
          "word": "farmer",
          "zh": "農夫",
          "definition": "a person who grows vegetables and keeps farm animals"
         },
         {
          "word": "waiter",
          "zh": "男服務生",
          "definition": "a person who takes food to tables in a restaurant"
         }
        ]
       }
      ]
     }
    },
    {
     "id": "vset-trial-science",
     "document": {
      "schema_version": "vocab-1.0",
      "set": {
       "title": "科學單字（示範）",
       "grade": "示範",
       "level": "A"
      },
      "words": [
       {
        "id": "w1",
        "word": "oxygen",
        "pos": "n.",
        "zh": "氧氣",
        "definition": "a gas in the air that people and animals need to stay alive",
        "example": "People need oxygen from the air to breathe and stay alive.",
        "example_zh": "人們需要空氣中的氧氣來呼吸和維持生命。",
        "distractors": [
         {
          "word": "hydrogen",
          "zh": "氫氣",
          "definition": "a very light gas that can burn and is part of water"
         },
         {
          "word": "calcium",
          "zh": "鈣",
          "definition": "a substance found in milk and cheese that helps build strong bones and teeth"
         },
         {
          "word": "nitrogen",
          "zh": "氮氣",
          "definition": "a gas that makes up most of the air around us"
         }
        ]
       },
       {
        "id": "w2",
        "word": "molecule",
        "pos": "n.",
        "zh": "分子",
        "definition": "a very small group of two or more atoms joined together",
        "example": "A water molecule is made of two hydrogen atoms and one oxygen atom.",
        "example_zh": "一個水分子由兩個氫原子和一個氧原子組成。",
        "distractors": [
         {
          "word": "element",
          "zh": "元素",
          "definition": "a basic material made of only one type of atom"
         },
         {
          "word": "cell",
          "zh": "細胞",
          "definition": "the smallest living part of a plant or an animal"
         },
         {
          "word": "liquid",
          "zh": "液體",
          "definition": "a substance such as water or milk that flows and can be poured"
         }
        ]
       },
       {
        "id": "w3",
        "word": "atom",
        "pos": "n.",
        "zh": "原子",
        "definition": "a very small part of matter that makes up everything around us",
        "example": "An atom has a center with tiny moving parts around it.",
        "example_zh": "原子有一個中心，周圍有微小的粒子在移動。",
        "distractors": [
         {
          "word": "electron",
          "zh": "電子",
          "definition": "a tiny piece with a negative electric charge that can flow through wires"
         },
         {
          "word": "planet",
          "zh": "行星",
          "definition": "a large round object that travels around a star"
         },
         {
          "word": "crystal",
          "zh": "晶體",
          "definition": "a solid material with a regular shape and flat sides"
         }
        ]
       },
       {
        "id": "w4",
        "word": "experiment",
        "pos": "n.",
        "zh": "實驗",
        "definition": "a test you do to learn what happens or find out if an idea is right",
        "example": "In our science experiment, we put a plant in the dark to see if it could grow.",
        "example_zh": "在我們的科學實驗中，我們把植物放在黑暗中，看看它是否能生長。",
        "distractors": [
         {
          "word": "performance",
          "zh": "表演",
          "definition": "a show where people sing, dance, or act for others"
         },
         {
          "word": "competition",
          "zh": "比賽",
          "definition": "an event where people try to win against each other"
         },
         {
          "word": "advertisement",
          "zh": "廣告",
          "definition": "a picture, short film or notice that tries to make people buy something"
         }
        ]
       },
       {
        "id": "w5",
        "word": "laboratory",
        "pos": "n.",
        "zh": "實驗室",
        "definition": "a room or building where people do science tests and study things",
        "example": "The scientist put on safety glasses before working with chemicals in the laboratory.",
        "example_zh": "科學家在實驗室使用化學藥品前，先戴上護目鏡。",
        "distractors": [
         {
          "word": "library",
          "zh": "圖書館",
          "definition": "a place where people can read and borrow books"
         },
         {
          "word": "museum",
          "zh": "博物館",
          "definition": "a building where people can look at old, interesting or valuable things"
         },
         {
          "word": "factory",
          "zh": "工廠",
          "definition": "a building where workers and machines make many products"
         }
        ]
       },
       {
        "id": "w6",
        "word": "microscope",
        "pos": "n.",
        "zh": "顯微鏡",
        "definition": "a tool that makes very small things look much bigger",
        "example": "We used a microscope to see the tiny cells in a leaf.",
        "example_zh": "我們用顯微鏡觀察葉子裡微小的細胞。",
        "distractors": [
         {
          "word": "telescope",
          "zh": "望遠鏡",
          "definition": "a tool that helps people see things that are very far away"
         },
         {
          "word": "camera",
          "zh": "相機",
          "definition": "a device used to take photographs or videos of people and things"
         },
         {
          "word": "thermometer",
          "zh": "溫度計",
          "definition": "a tool used to find out how hot or cold something or someone is"
         }
        ]
       },
       {
        "id": "w7",
        "word": "planet",
        "pos": "n.",
        "zh": "行星",
        "definition": "a large round object in space that moves around a star",
        "example": "Earth is the third planet from the Sun.",
        "example_zh": "地球是距離太陽第三近的行星。",
        "distractors": [
         {
          "word": "comet",
          "zh": "彗星",
          "definition": "an object in space made of ice and dust that can have a long bright tail"
         },
         {
          "word": "moon",
          "zh": "月亮",
          "definition": "the large round object that moves around the Earth and shines at night"
         },
         {
          "word": "star",
          "zh": "恆星",
          "definition": "a very large hot ball of burning gas in space that gives off bright light"
         }
        ]
       },
       {
        "id": "w8",
        "word": "element",
        "pos": "n.",
        "zh": "元素",
        "definition": "a basic material made of one type of atom that cannot be made into simpler materials by chemistry",
        "example": "Gold is a chemical element with the symbol Au.",
        "example_zh": "金是一種化學元素，符號是 Au。",
        "distractors": [
         {
          "word": "compound",
          "zh": "化合物",
          "definition": "a material made when two or more different types of atoms join together"
         },
         {
          "word": "mixture",
          "zh": "混合物",
          "definition": "two or more materials put together without becoming a new material"
         },
         {
          "word": "mineral",
          "zh": "礦物",
          "definition": "a natural solid material found in the ground or in rocks"
         }
        ]
       },
       {
        "id": "w9",
        "word": "scientist",
        "pos": "n.",
        "zh": "科學家",
        "definition": "a person who studies the world and does tests to learn new things",
        "example": "The scientist studied how plants grow in different kinds of light.",
        "example_zh": "這位科學家研究植物在不同光線下如何生長。",
        "distractors": [
         {
          "word": "artist",
          "zh": "藝術家",
          "definition": "a person who makes pictures, paintings, or other art"
         },
         {
          "word": "dancer",
          "zh": "舞者",
          "definition": "a person who moves their body to music, often as a job or on a stage"
         },
         {
          "word": "musician",
          "zh": "音樂家",
          "definition": "a person who plays music or writes songs"
         }
        ]
       },
       {
        "id": "w10",
        "word": "engineer",
        "pos": "n.",
        "zh": "工程師",
        "definition": "a person who uses science and maths to design or build useful things",
        "example": "The bridge engineer checked if the new bridge was strong enough for cars.",
        "example_zh": "橋梁工程師檢查新橋是否足夠堅固，能讓汽車通行。",
        "distractors": [
         {
          "word": "architect",
          "zh": "建築師",
          "definition": "a person who plans how buildings should look and be built"
         },
         {
          "word": "astronaut",
          "zh": "太空人",
          "definition": "a person who is trained to fly in a spacecraft and work in outer space"
         },
         {
          "word": "technician",
          "zh": "技術人員",
          "definition": "a person who works with and takes care of special equipment"
         }
        ]
       }
      ]
     }
    }
   ],
   "domains": [
    {
     "id": "dom-trial-food",
     "name": "Food",
     "note": "",
     "words": [
      {
       "word": "apple",
       "pos": "n.",
       "zh": "蘋果",
       "definition": "a round fruit with red or green skin and a firm white inside",
       "example": "I eat a fresh apple every morning for breakfast.",
       "example_zh": "我每天早上早餐都吃一顆新鮮的蘋果。",
       "level": 1,
       "hint": "你想告訴朋友你每天早餐都會吃一顆水果時。",
       "phrases": [
        "apple pie",
        "apple juice"
       ],
       "chunks": [
        {
         "en": "eat an apple",
         "zh": "吃一顆蘋果"
        },
        {
         "en": "a slice of apple",
         "zh": "一片蘋果"
        }
       ]
      },
      {
       "word": "bread",
       "pos": "n.",
       "zh": "麵包",
       "definition": "a basic food made of flour, water, and yeast baked together",
       "example": "She bought a fresh loaf of bread from the bakery.",
       "example_zh": "她從麵包店買了一條新鮮的麵包。",
       "level": 1,
       "hint": "去烘焙坊買早餐主食時，你會怎麼說？",
       "phrases": [
        "white bread",
        "a loaf of bread"
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "bake fresh bread",
         "zh": "烤新鮮麵包"
        },
        {
         "en": "a slice of bread",
         "zh": "一片麵包"
        }
       ]
      },
      {
       "word": "milk",
       "pos": "n.",
       "zh": "牛奶",
       "definition": "a white liquid produced by cows or goats for drinking",
       "example": "He likes to drink a glass of warm milk before bed.",
       "example_zh": "他喜歡在睡前喝一杯溫牛奶。",
       "level": 1,
       "hint": "睡前想喝杯溫熱飲品幫助睡眠時。",
       "phrases": [
        "fresh milk",
        "a glass of milk"
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "drink a glass of milk",
         "zh": "喝一杯牛奶"
        },
        {
         "en": "add milk to coffee",
         "zh": "在咖啡裡加牛奶"
        }
       ]
      },
      {
       "word": "soup",
       "pos": "n.",
       "zh": "湯",
       "definition": "a liquid dish made by boiling meat, fish, or vegetables in water",
       "example": "A hot bowl of chicken soup is perfect on a rainy day.",
       "example_zh": "下雨天來一碗熱雞湯最棒了。",
       "level": 1,
       "hint": "天冷時想喝熱熱的流質料理該怎麼表達？",
       "phrases": [
        "chicken soup",
        "make soup"
       ],
       "chunks": [
        {
         "en": "a bowl of hot soup",
         "zh": "一碗熱湯"
        },
        {
         "en": "make vegetable soup",
         "zh": "煮蔬菜湯"
        }
       ]
      },
      {
       "word": "rice",
       "pos": "n.",
       "zh": "米飯",
       "definition": "small white or brown grains from a plant grown in wet fields",
       "example": "We usually have steamed rice with our dinner.",
       "example_zh": "我們晚餐通常配蒸好的米飯。",
       "level": 1,
       "hint": "向外國朋友介紹亞洲人的主食時。",
       "phrases": [
        "fried rice",
        "steamed rice"
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "eat rice for dinner",
         "zh": "晚餐吃米飯"
        },
        {
         "en": "a bowl of rice",
         "zh": "一碗飯"
        }
       ]
      },
      {
       "word": "cook",
       "pos": "v.",
       "zh": "烹煮",
       "definition": "to prepare food by using heat such as boiling or baking",
       "example": "My dad loves to cook dinner for the family on weekends.",
       "example_zh": "我爸爸喜歡在週末下廚給全家人吃。",
       "level": 1,
       "hint": "形容家人在廚房準備熱食的動作。",
       "phrases": [
        "cook dinner",
        "cook for someone"
       ],
       "family": [
        {
         "word": "cook",
         "pos": "n.",
         "zh": "廚師"
        },
        {
         "word": "cooker",
         "pos": "n.",
         "zh": "炊具"
        }
       ],
       "chunks": [
        {
         "en": "cook a meal for someone",
         "zh": "為某人做一頓飯"
        },
        {
         "en": "learn how to cook",
         "zh": "學習如何做菜"
        }
       ]
      },
      {
       "word": "hungry",
       "pos": "adj.",
       "zh": "飢餓的",
       "definition": "feeling a need or desire to eat something",
       "example": "The children were very hungry after playing outside all afternoon.",
       "example_zh": "孩子們在戶外玩了一整個下午後非常飢餓。",
       "level": 1,
       "hint": "下課或下班肚子餓時該怎麼說？",
       "phrases": [],
       "family": [
        {
         "word": "hunger",
         "pos": "n.",
         "zh": "飢餓"
        }
       ],
       "chunks": [
        {
         "en": "feel hungry",
         "zh": "感到飢餓"
        },
        {
         "en": "get hungry after work",
         "zh": "下班後肚子餓"
        }
       ]
      },
      {
       "word": "sweet",
       "pos": "adj.",
       "zh": "甜的",
       "definition": "having a pleasant taste like that of sugar or honey",
       "example": "This ripe mango is very sweet and juicy.",
       "example_zh": "這顆成熟的芒果非常甜又多汁。",
       "level": 1,
       "hint": "形容吃到含糖量高或甜美的水果滋味。",
       "phrases": [
        "sweet taste"
       ],
       "family": [
        {
         "word": "sweeten",
         "pos": "v.",
         "zh": "使變甜"
        },
        {
         "word": "sweetness",
         "pos": "n.",
         "zh": "甜味"
        }
       ],
       "chunks": [
        {
         "en": "taste very sweet",
         "zh": "嚐起來很甜"
        },
        {
         "en": "have a sweet tooth",
         "zh": "喜愛吃甜食"
        }
       ]
      },
      {
       "word": "snack",
       "pos": "n.",
       "zh": "點心",
       "definition": "a small amount of food eaten between regular meals",
       "example": "I grabbed a healthy snack of almonds between meetings.",
       "example_zh": "我在會議之間拿了一小份杏仁當健康點心吃。",
       "level": 1,
       "hint": "下午茶時間想吃點小東西墊墊胃時。",
       "phrases": [
        "late-night snack",
        "healthy snack"
       ],
       "chunks": [
        {
         "en": "have a midnight snack",
         "zh": "吃宵夜"
        },
        {
         "en": "grab a quick snack",
         "zh": "隨手抓點心吃"
        }
       ]
      },
      {
       "word": "fruit",
       "pos": "n.",
       "zh": "水果",
       "definition": "the sweet part of a plant that contains seeds and can be eaten",
       "example": "Fresh fruit is a great source of natural vitamins.",
       "example_zh": "新鮮水果是天然維生素的絕佳來源。",
       "level": 1,
       "hint": "勸朋友多補充維生素、多吃產自植物的甜美實體。",
       "phrases": [
        "fresh fruit",
        "fruit salad"
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "eat fresh fruit daily",
         "zh": "每天吃新鮮水果"
        },
        {
         "en": "a basket of fruit",
         "zh": "一籃水果"
        }
       ]
      },
      {
       "word": "recipe",
       "pos": "n.",
       "zh": "食譜",
       "definition": "a set of instructions that tells you how to make a dish",
       "example": "I followed a secret recipe to bake this chocolate cake.",
       "example_zh": "我照著私房食譜烤了這個巧克力蛋糕。",
       "level": 2,
       "hint": "想請教別人某道名菜的做法步驟時。",
       "phrases": [
        "follow a recipe",
        "secret recipe"
       ],
       "chunks": [
        {
         "en": "follow a simple recipe",
         "zh": "遵循簡單的食譜"
        },
        {
         "en": "share a family recipe",
         "zh": "分享家傳食譜"
        }
       ]
      },
      {
       "word": "ingredient",
       "pos": "n.",
       "zh": "食材；成分",
       "definition": "any of the foods or substances that are combined to make a dish",
       "example": "Fresh basil is the key ingredient in this Italian sauce.",
       "example_zh": "新鮮羅勒是這道義式醬料的關鍵食材。",
       "level": 2,
       "hint": "跟同事討論做這道菜需要採買哪些材料時。",
       "phrases": [
        "key ingredient",
        "fresh ingredients"
       ],
       "chunks": [
        {
         "en": "the main ingredient in something",
         "zh": "某道菜的主要食材"
        },
        {
         "en": "buy high-quality ingredients",
         "zh": "購買優質食材"
        }
       ]
      },
      {
       "word": "appetizer",
       "pos": "n.",
       "zh": "前菜",
       "definition": "a small dish served before the main part of a meal",
       "example": "We ordered garlic bread as an appetizer while waiting for the steak.",
       "example_zh": "我們在等牛排時點了香蒜麵包作為前菜。",
       "level": 2,
       "hint": "在西餐廳點主餐前先開胃的小菜。",
       "phrases": [
        "order an appetizer"
       ],
       "family": [
        {
         "word": "appetite",
         "pos": "n.",
         "zh": "食慾"
        },
        {
         "word": "appetizing",
         "pos": "adj.",
         "zh": "令人胃口大開的"
        }
       ],
       "chunks": [
        {
         "en": "serve something as an appetizer",
         "zh": "將某物作為前菜上桌"
        },
        {
         "en": "choose an appetizer from the menu",
         "zh": "從菜單選擇一道前菜"
        }
       ]
      },
      {
       "word": "dessert",
       "pos": "n.",
       "zh": "甜點",
       "definition": "sweet food eaten at the end of a meal",
       "example": "They served vanilla ice cream for dessert.",
       "example_zh": "他們端出香草冰淇淋當作甜點。",
       "level": 2,
       "hint": "吃完主餐後，服務生問你要不要來點甜食。",
       "phrases": [
        "dessert menu",
        "have something for dessert"
       ],
       "chunks": [
        {
         "en": "order dessert after the main course",
         "zh": "主菜後點甜點"
        },
        {
         "en": "save room for dessert",
         "zh": "留肚皮吃甜點"
        }
       ]
      },
      {
       "word": "marinate",
       "pos": "v.",
       "zh": "醃漬",
       "definition": "to soak food in a seasoned liquid before preparing it",
       "example": "You should marinate the chicken overnight for better flavor.",
       "example_zh": "你應該把雞肉醃漬過夜以獲得更棒的風味。",
       "level": 2,
       "hint": "烤肉前先將肉片浸泡醬汁入味時。",
       "phrases": [
        "marinate the meat"
       ],
       "family": [
        {
         "word": "marinade",
         "pos": "n.",
         "zh": "醃醬"
        }
       ],
       "chunks": [
        {
         "en": "marinate something in sauce",
         "zh": "將某物浸泡在醬汁中醃漬"
        },
        {
         "en": "marinate something overnight",
         "zh": "將某物醃漬過夜"
        }
       ]
      },
      {
       "word": "leftover",
       "pos": "n.",
       "zh": "剩菜",
       "definition": "food that remains unconsumed at the end of a meal",
       "example": "I packed the leftover in a box to eat for lunch tomorrow.",
       "example_zh": "我把剩菜打包裝盒，準備明天中午吃。",
       "level": 2,
       "hint": "晚餐沒吃完打包帶走，隔天加熱再吃。",
       "phrases": [],
       "chunks": [
        {
         "en": "heat up the leftover",
         "zh": "加熱剩菜"
        },
        {
         "en": "pack the leftover in a container",
         "zh": "把剩菜打包進盒子"
        }
       ]
      },
      {
       "word": "beverage",
       "pos": "n.",
       "zh": "飲料",
       "definition": "a drink of any type, such as tea, coffee, or juice",
       "example": "The restaurant offers a free beverage with every lunch combo.",
       "example_zh": "這間餐廳每一款商業午餐套餐都附贈免費飲料。",
       "level": 2,
       "hint": "在菜單上方看到的各類非純水飲品總稱。",
       "phrases": [
        "alcoholic beverage",
        "cold beverage"
       ],
       "chunks": [
        {
         "en": "serve hot and cold beverages",
         "zh": "提供冷熱飲料"
        },
        {
         "en": "choose a beverage from the list",
         "zh": "從選單中挑選飲料"
        }
       ]
      },
      {
       "word": "delicious",
       "pos": "adj.",
       "zh": "美味可口的",
       "definition": "having a very pleasant taste or smell",
       "example": "The soup was so delicious that I asked for a second bowl.",
       "example_zh": "這道湯太美味可口了，我又要了一碗。",
       "level": 2,
       "hint": "讚美主廚把這道料理做得很美味。",
       "phrases": [
        "look delicious",
        "taste delicious"
       ],
       "chunks": [
        {
         "en": "prepare a delicious meal",
         "zh": "準備美味的一餐"
        },
        {
         "en": "smell absolutely delicious",
         "zh": "聞起來超級美味"
        }
       ]
      },
      {
       "word": "organic",
       "pos": "adj.",
       "zh": "有機的",
       "definition": "produced without using artificial chemicals or pesticides",
       "example": "This supermarket specializes in selling organic vegetables.",
       "example_zh": "這家超市專門販售有機蔬菜。",
       "level": 2,
       "hint": "選購無農藥、天然栽種的農產品時。",
       "phrases": [
        "organic food",
        "organic farming"
       ],
       "family": [
        {
         "word": "organically",
         "pos": "adv.",
         "zh": "有機地"
        },
        {
         "word": "organism",
         "pos": "n.",
         "zh": "生物體"
        }
       ],
       "chunks": [
        {
         "en": "buy organic produce",
         "zh": "購買有機農產品"
        },
        {
         "en": "certified organic food",
         "zh": "通過認證的有機食品"
        }
       ]
      },
      {
       "word": "cuisine",
       "pos": "n.",
       "zh": "美食料理",
       "definition": "a style or method of preparing food characteristic of a region",
       "example": "Tokyo is famous for offering a wide variety of international cuisine.",
       "example_zh": "東京以提供豐富多樣的國際美食料理而聞名。",
       "level": 2,
       "hint": "聊到某地區具有特色的飲食文化或風格時。",
       "phrases": [
        "Italian cuisine",
        "local cuisine"
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "sample traditional local cuisine",
         "zh": "品嚐傳統在地美食料理"
        },
        {
         "en": "enjoy fine dining cuisine",
         "zh": "享受高檔美食料理"
        }
       ]
      },
      {
       "word": "caramelize",
       "pos": "v.",
       "zh": "焦糖化",
       "definition": "to heat sugar or natural sugars in food until brown and rich",
       "example": "Be sure to caramelize the onions slowly to enhance their natural sweetness.",
       "example_zh": "務必慢火將洋蔥焦糖化，以提升其天然甜味。",
       "level": 3,
       "hint": "形容加熱洋蔥或糖，使其變棕色且帶濃郁香氣的烹飪法。",
       "phrases": [
        "caramelize onions"
       ],
       "family": [
        {
         "word": "caramel",
         "pos": "n.",
         "zh": "焦糖"
        },
        {
         "word": "caramelization",
         "pos": "n.",
         "zh": "焦糖化反應"
        }
       ],
       "chunks": [
        {
         "en": "caramelize sugar in a pan",
         "zh": "在平底鍋裡將糖焦糖化"
        },
        {
         "en": "caramelize something over low heat",
         "zh": "用小火將某物焦糖化"
        }
       ]
      },
      {
       "word": "nutrient",
       "pos": "n.",
       "zh": "營養素",
       "definition": "a substance that plants or animals need to live and grow",
       "example": "Spinach is packed with vital nutrient compounds essential for health.",
       "example_zh": "菠菜富含對健康至關重要的營養素化合物。",
       "level": 3,
       "hint": "營養師分析食物中所含健康要素時。",
       "phrases": [
        "essential nutrient",
        "nutrient density"
       ],
       "family": [
        {
         "word": "nutrition",
         "pos": "n.",
         "zh": "營養"
        },
        {
         "word": "nutritious",
         "pos": "adj.",
         "zh": "營養豐富的"
        }
       ],
       "chunks": [
        {
         "en": "absorb an essential nutrient",
         "zh": "吸收必需營養素"
        },
        {
         "en": "rich in vital nutrients",
         "zh": "富含重要營養素"
        }
       ]
      },
      {
       "word": "fermentation",
       "pos": "n.",
       "zh": "發酵",
       "definition": "a chemical process in which micro-organisms break down substances like sugar into alcohol or acid",
       "example": "Kimchi gains its sour flavor through a natural process of fermentation.",
       "example_zh": "泡菜透過天然的發酵過程取得酸味。",
       "level": 3,
       "hint": "討論釀酒、做酸菜或優格時的生物化學過程。",
       "phrases": [
        "fermentation process"
       ],
       "family": [
        {
         "word": "ferment",
         "pos": "v.",
         "zh": "使發酵"
        }
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "undergo natural fermentation",
         "zh": "進行天然發酵"
        },
        {
         "en": "the process of fermentation",
         "zh": "發酵過程"
        }
       ]
      },
      {
       "word": "sous-vide",
       "pos": "n.",
       "zh": "舒適低溫烹調",
       "definition": "a method of preparing food in sealed plastic bags in a warm water bath",
       "example": "The steak was prepared using sous-vide to keep it juicy and tender.",
       "example_zh": "這塊牛排採用舒適低溫烹調，以保持多汁鮮嫩。",
       "level": 3,
       "hint": "主廚使用真空密封袋水浴熟化的法式專業技術。",
       "phrases": [
        "sous-vide cooking"
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "cook something using sous-vide",
         "zh": "用舒適低溫烹調法做某菜"
        },
        {
         "en": "a sous-vide machine",
         "zh": "低溫慢煮機（舒肥機）"
        }
       ]
      },
      {
       "word": "emulsify",
       "pos": "n.",
       "zh": "乳化",
       "definition": "to combine two liquids that do not normally mix together easily, like oil and water",
       "example": "Whisk the oil into the vinegar slowly to emulsify the salad dressing.",
       "example_zh": "將油慢慢攪拌加入醋中，使沙拉醬乳化。",
       "level": 3,
       "hint": "做美乃滋時將油跟水性液體均勻融合的技術。",
       "phrases": [
        "emulsify the sauce"
       ],
       "family": [
        {
         "word": "emulsion",
         "pos": "n.",
         "zh": "乳化液"
        },
        {
         "word": "emulsifier",
         "pos": "n.",
         "zh": "乳化劑"
        }
       ],
       "chunks": [
        {
         "en": "emulsify oil and vinegar",
         "zh": "將油與醋乳化"
        },
        {
         "en": "help emulsify the ingredients",
         "zh": "有助於乳化食材"
        }
       ]
      },
      {
       "word": "pasteurization",
       "pos": "n.",
       "zh": "巴氏殺菌",
       "definition": "a heat treatment process that destroys harmful bacteria in liquids like milk",
       "example": "Modern milk production relies on pasteurization to make it safe for drinking.",
       "example_zh": "現代鮮乳生產依賴巴氏殺菌，使其可以安全飲用。",
       "level": 3,
       "hint": "食品加工中以加熱殺死鮮奶有害菌的專業工法。",
       "phrases": [
        "flash pasteurization"
       ],
       "family": [
        {
         "word": "pasteurize",
         "pos": "v.",
         "zh": "巴氏殺菌"
        }
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "undergo pasteurization",
         "zh": "經過巴氏殺菌"
        },
        {
         "en": "the heat process of pasteurization",
         "zh": "巴氏殺菌的加熱程序"
        }
       ]
      },
      {
       "word": "umami",
       "pos": "n.",
       "zh": "鮮味",
       "definition": "a savory, pleasant taste produced by glutamates, distinct from sweet, salty, sour, or bitter",
       "example": "Miso paste adds a deep sense of umami to the broth.",
       "example_zh": "味噌醬為高湯增添了深濃的鮮味感。",
       "level": 3,
       "hint": "形容高湯、起司或香菇中第十五種獨立味覺感受。",
       "phrases": [
        "rich in umami",
        "umami flavor"
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "enhance the umami flavor",
         "zh": "提升鮮味"
        },
        {
         "en": "a strong sense of umami",
         "zh": "強烈的鮮味"
        }
       ]
      },
      {
       "word": "preservative",
       "pos": "n.",
       "zh": "防腐劑",
       "definition": "a chemical substance added to food to prevent it from decaying",
       "example": "This canned soup contains no artificial preservative ingredients.",
       "example_zh": "這款罐頭湯不含任何人工防腐劑成分。",
       "level": 3,
       "hint": "檢視食品標籤時，強調無添加抑菌化學物質。",
       "phrases": [
        "chemical preservative",
        "no artificial preservatives"
       ],
       "family": [
        {
         "word": "preserve",
         "pos": "v.",
         "zh": "保存；防腐"
        },
        {
         "word": "preservation",
         "pos": "n.",
         "zh": "保存"
        }
       ],
       "chunks": [
        {
         "en": "add a preservative to food",
         "zh": "在食品中加入防腐劑"
        },
        {
         "en": "free from artificial preservatives",
         "zh": "不含人工防腐劑"
        }
       ]
      },
      {
       "word": "gastronomy",
       "pos": "n.",
       "zh": "美食學",
       "definition": "the art and science of good eating and culinary culture",
       "example": "France has long been recognized as a world leader in high gastronomy.",
       "example_zh": "法國長期以來被公認為高級美食學的世界領頭羊。",
       "level": 3,
       "hint": "研究飲食藝術、講究餐飲品質的學問領域。",
       "phrases": [
        "molecular gastronomy"
       ],
       "family": [
        {
         "word": "gastronomic",
         "pos": "adj.",
         "zh": "美食學的"
        },
        {
         "word": "gastronome",
         "pos": "n.",
         "zh": "美食家"
        }
       ],
       "forms": {
        "pl": ""
       },
       "chunks": [
        {
         "en": "study modern gastronomy",
         "zh": "研究現代美食學"
        },
        {
         "en": "a master of gastronomy",
         "zh": "美食學大師"
        }
       ]
      },
      {
       "word": "culinary",
       "pos": "adj.",
       "zh": "烹飪的",
       "definition": "related to preparing food or kitchen practices",
       "example": "She decided to enroll in a famous culinary school in Paris.",
       "example_zh": "她決定報名參加巴黎一家著名的烹飪學校。",
       "level": 3,
       "hint": "形容與廚藝、烹飪藝術相關的事務或學校。",
       "phrases": [
        "culinary arts",
        "culinary skills"
       ],
       "chunks": [
        {
         "en": "attend a culinary school",
         "zh": "就讀烹飪學校"
        },
        {
         "en": "develop outstanding culinary skills",
         "zh": "發展出色的烹飪技巧"
        }
       ]
      }
     ]
    },
    {
     "id": "dom-trial-snack",
     "name": "點心",
     "note": "",
     "words": [
      {
       "word": "snack",
       "pos": "n.",
       "zh": "零食",
       "definition": "a small amount of food eaten between meals",
       "example": "I always eat a small snack in the afternoon.",
       "example_zh": "我下午總是會吃一點小零食。",
       "level": 1,
       "hint": "描述你在兩餐之間吃的小食物。",
       "phrases": [
        "have a snack",
        "healthy snack"
       ],
       "chunks": [
        {
         "en": "grab a quick snack",
         "zh": "快速吃個零食"
        }
       ]
      },
      {
       "word": "cake",
       "pos": "n.",
       "zh": "蛋糕",
       "definition": "a sweet baked food made from flour, sugar, and eggs",
       "example": "We bought a chocolate cake for his birthday.",
       "example_zh": "我們買了一個巧克力蛋糕幫他慶生。",
       "level": 1,
       "hint": "生日派對上不可或缺的甜食。",
       "phrases": [
        "birthday cake",
        "slice of cake"
       ]
      },
      {
       "word": "cookie",
       "pos": "n.",
       "zh": "餅乾",
       "definition": "a thin, flat, sweet baked good that is usually small",
       "example": "She ate a chocolate cookie with a glass of milk.",
       "example_zh": "她喝了一杯牛奶並吃了一塊巧克力餅乾。",
       "level": 1,
       "hint": "搭配牛奶一起吃的硬質甜點。",
       "phrases": [
        "chocolate chip cookie"
       ]
      },
      {
       "word": "candy",
       "pos": "n.",
       "zh": "糖果",
       "definition": "a sweet food made mostly of sugar",
       "example": "Children love to buy candy at the store.",
       "example_zh": "小朋友喜歡在商店買糖果。",
       "level": 1,
       "hint": "萬聖節或小朋友最愛的砂糖甜食。",
       "phrases": [
        "sweet candy"
       ]
      },
      {
       "word": "donut",
       "pos": "n.",
       "zh": "甜甜圈",
       "definition": "a small ring-shaped fried cake",
       "example": "He bought a sweet donut to go with his coffee.",
       "example_zh": "他買了一個甜甜圈來搭配咖啡。",
       "level": 1,
       "hint": "形容中間有一個洞的油炸甜點。",
       "phrases": []
      },
      {
       "word": "pie",
       "pos": "n.",
       "zh": "派",
       "definition": "a baked dish of fruit or meat with a pastry crust",
       "example": "My grandmother makes a delicious apple pie.",
       "example_zh": "我奶奶做美味的蘋果派。",
       "level": 1,
       "hint": "包著蘋果或內餡的烘焙派點。",
       "phrases": [
        "apple pie"
       ]
      },
      {
       "word": "bread",
       "pos": "n.",
       "zh": "麵包",
       "definition": "a baked food made from dough of flour and water",
       "example": "I like to eat warm bread with butter.",
       "example_zh": "我喜歡吃沾奶油的熱麵包。",
       "level": 1,
       "hint": "早餐或點心常吃的麵粉主食。",
       "phrases": [],
       "forms": {
        "pl": ""
       }
      },
      {
       "word": "toast",
       "pos": "n.",
       "zh": "吐司",
       "definition": "slices of baked flour food made warm and brown by heat",
       "example": "She put jam on her toast for a morning tea.",
       "example_zh": "她在吐司上塗了果醬當作早茶點心。",
       "level": 1,
       "hint": "烤得金黃酥脆的薄片麵包。",
       "phrases": [],
       "forms": {
        "pl": ""
       }
      },
      {
       "word": "fruit",
       "pos": "n.",
       "zh": "水果",
       "definition": "the sweet product of a tree or plant that contains seeds",
       "example": "Fresh fruit is a very healthy choice for tea time.",
       "example_zh": "新鮮水果是下午茶非常健康的選擇。",
       "level": 1,
       "hint": "健康無負擔的天然點心。",
       "phrases": []
      },
      {
       "word": "nut",
       "pos": "n.",
       "zh": "堅果",
       "definition": "a hard-shelled seed or fruit that can be eaten",
       "example": "She added a roasted nut on top of the cream.",
       "example_zh": "她在鮮奶油頂端放了一顆烤堅果。",
       "level": 1,
       "hint": "有硬殼、富含油脂的健康小點心。",
       "phrases": []
      },
      {
       "word": "popcorn",
       "pos": "n.",
       "zh": "爆米花",
       "definition": "seeds of maize heated until they burst open into a soft treat",
       "example": "We always get popcorn when watching movies.",
       "example_zh": "我們看電影時總是會買爆米花。",
       "level": 1,
       "hint": "看電影時最經典的點心。",
       "phrases": [],
       "forms": {
        "pl": ""
       }
      },
      {
       "word": "ice cream",
       "pos": "n.",
       "zh": "冰淇淋",
       "definition": "a sweet frozen food made from milk fat",
       "example": "Eating ice cream on a hot day feels great.",
       "example_zh": "在大熱天吃冰淇淋感覺真棒。",
       "level": 1,
       "hint": "夏天最受歡迎的冰涼奶製甜食。",
       "phrases": []
      },
      {
       "word": "chocolate",
       "pos": "n.",
       "zh": "巧克力",
       "definition": "a sweet brown food made from cocoa seeds",
       "example": "A box of dark chocolate makes a fine gift.",
       "example_zh": "一盒黑巧克力是很好的禮物。",
       "level": 1,
       "hint": "情人節常送的可可甜點。",
       "phrases": []
      },
      {
       "word": "chip",
       "pos": "n.",
       "zh": "洋芋片",
       "definition": "a thin crisp slice of potato fried or baked",
       "example": "He ate one salty chip from the bag.",
       "example_zh": "他從袋子裡拿了一片鹹洋芋片來吃。",
       "level": 1,
       "hint": "薄薄脆脆的馬鈴薯鹹點心。",
       "phrases": []
      },
      {
       "word": "pudding",
       "pos": "n.",
       "zh": "布丁",
       "definition": "a sweet, soft food made with milk, sugar, and eggs",
       "example": "The soft egg pudding tastes smooth and sweet.",
       "example_zh": "這款軟嫩的雞蛋布丁吃起來滑順甘甜。",
       "level": 1,
       "hint": "口感滑嫩 Q 彈的經典甜點。",
       "phrases": []
      },
      {
       "word": "jelly",
       "pos": "n.",
       "zh": "果凍",
       "definition": "a sweet, clear, firm food made from fruit juice",
       "example": "The kids love strawberry jelly for dessert.",
       "example_zh": "小朋友們很喜歡草莓果凍當甜點。",
       "level": 1,
       "hint": "晶瑩剔透且富有彈性的水果風味點心。",
       "phrases": []
      },
      {
       "word": "waffle",
       "pos": "n.",
       "zh": "鬆餅",
       "definition": "a crisp pancake with a pattern of square holes",
       "example": "She ordered a warm waffle with honey on top.",
       "example_zh": "她點了一份淋上蜂蜜的溫熱鬆餅。",
       "level": 1,
       "hint": "表面有方格圖案的烤糕餅。",
       "phrases": []
      },
      {
       "word": "pancake",
       "pos": "n.",
       "zh": "煎餅",
       "definition": "a thin, flat, round food fried on both sides",
       "example": "I like to eat a sweet pancake for breakfast.",
       "example_zh": "我喜歡在早餐吃甜煎餅。",
       "level": 1,
       "hint": "平底鍋煎出來的圓形軟餅。",
       "phrases": []
      },
      {
       "word": "muffin",
       "pos": "n.",
       "zh": "馬芬",
       "definition": "a small cup-shaped baked sweet bread",
       "example": "He grabbed a blueberry muffin before leaving.",
       "example_zh": "他出門前拿了一個藍莓馬芬。",
       "level": 1,
       "hint": "杯狀的美式小蛋糕。",
       "phrases": []
      },
      {
       "word": "tart",
       "pos": "n.",
       "zh": "塔餅",
       "definition": "an open pastry case containing a sweet filling",
       "example": "This lemon tart has a sour and sweet taste.",
       "example_zh": "這個檸檬塔餅帶有酸酸甜甜的滋味。",
       "level": 1,
       "hint": "上面放水果或檸檬餡的水果塔。",
       "phrases": []
      },
      {
       "word": "puff",
       "pos": "n.",
       "zh": "泡芙",
       "definition": "a light pastry filled with cream or sweet filling",
       "example": "The cream puff is filled with smooth vanilla.",
       "example_zh": "這顆泡芙裡面塞滿了滑順的香草內餡。",
       "level": 1,
       "hint": "外皮蓬鬆、裡面塞滿奶油的甜點。",
       "phrases": []
      },
      {
       "word": "cracker",
       "pos": "n.",
       "zh": "鹹餅乾",
       "definition": "a thin, dry, hard biscuit that is usually salty",
       "example": "She put cheese on top of a salty cracker.",
       "example_zh": "她在鹹餅乾上面放了起司。",
       "level": 1,
       "hint": "口感薄脆、常帶點鹽味的乾餅乾。",
       "phrases": []
      },
      {
       "word": "biscuit",
       "pos": "n.",
       "zh": "比司吉",
       "definition": "a small quick bread with a soft inside and firm crust",
       "example": "He enjoyed a warm biscuit with butter and tea.",
       "example_zh": "他享用了溫熱的比司吉配奶油和茶。",
       "level": 1,
       "hint": "外酥內軟、常搭配奶油食用的小麵餅。",
       "phrases": []
      },
      {
       "word": "yogurt",
       "pos": "n.",
       "zh": "優格",
       "definition": "a thick, liquid sour food made from milk",
       "example": "I eat fruit with fresh yogurt every afternoon.",
       "example_zh": "我每天下午都會吃水果配新鮮優格。",
       "level": 1,
       "hint": "微酸健康、常搭配水果的乳製品。",
       "phrases": [],
       "forms": {
        "pl": ""
       }
      },
      {
       "word": "sweet",
       "pos": "n.",
       "zh": "甜食",
       "definition": "a small piece of food containing lots of sugar",
       "example": "My mom gave me a tiny sweet after dinner.",
       "example_zh": "我媽媽在晚餐後給了我一顆小甜食。",
       "level": 1,
       "hint": "泛指糖果或精緻小甜品。",
       "phrases": []
      },
      {
       "word": "dessert",
       "pos": "n.",
       "zh": "甜點",
       "definition": "sweet food eaten at the end of a meal",
       "example": "We had fresh fruit for dessert tonight.",
       "example_zh": "我們今晚的甜點是新鮮水果。",
       "level": 1,
       "hint": "正餐過後享用的甜味食物。",
       "phrases": [],
       "chunks": [
        {
         "en": "have something for dessert",
         "zh": "吃某物當甜點"
        }
       ]
      },
      {
       "word": "pastry",
       "pos": "n.",
       "zh": "糕點",
       "definition": "a sweet baked food made from flour, fat, and milk",
       "example": "The local shop sells fresh pastry every morning.",
       "example_zh": "這間在地店家每天早上販售新鮮糕點。",
       "level": 1,
       "hint": "泛指精緻烘焙的麵包類或派類小點。",
       "phrases": []
      },
      {
       "word": "bakery",
       "pos": "n.",
       "zh": "烘焙坊",
       "definition": "a place where bread and cakes are made or sold",
       "example": "I smell fresh bread near the bakery.",
       "example_zh": "我在烘焙坊附近聞到了新鮮麵包香。",
       "level": 1,
       "hint": "專門賣麵包和蛋糕的店。",
       "phrases": []
      },
      {
       "word": "snack time",
       "pos": "phr.",
       "zh": "點心時間",
       "definition": "a planned short period during the day to eat light food",
       "example": "The kids are very happy when snack time arrives.",
       "example_zh": "點心時間一到，小朋友們都很開心。",
       "level": 1,
       "hint": "下午暫停工作或學習吃東西的時間。",
       "phrases": []
      },
      {
       "word": "bake",
       "pos": "v.",
       "zh": "烘焙",
       "definition": "to cook food using dry heat in an oven",
       "example": "We like to bake sweet goods on weekends.",
       "example_zh": "我們喜歡在週末烘焙甜食。",
       "level": 1,
       "hint": "使用烤箱製作麵包蛋糕等動作。",
       "phrases": [],
       "family": [
        {
         "word": "baker",
         "pos": "n.",
         "zh": "烘焙師"
        }
       ],
       "chunks": [
        {
         "en": "bake a cake",
         "zh": "烤蛋糕"
        }
       ]
      }
     ]
    }
   ]
  };
})(typeof window !== "undefined" ? window : globalThis);
