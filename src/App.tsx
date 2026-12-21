import { useState, useEffect } from 'react'
import {
  Layers,
  BookOpen,
  ListOrdered,
  List,
  Plus,
  Edit2,
  Trash2,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Check,
  HelpCircle,
  AlertTriangle,
  RefreshCw
} from 'lucide-react'

// ==========================================
// 型定義
// ==========================================
interface Word {
  id: string;
  vietnamese: string;
  japanese: string;
  partOfSpeech: string;
  exampleViet?: string;
  exampleJap?: string;
  createdAt: number;
}

// ==========================================
// 定数
// ==========================================
const PART_OF_SPEECH_OPTIONS = [
  '名詞',
  '動詞',
  '形容詞',
  '副詞',
  '代名詞',
  '前置詞',
  '接続詞',
  '助詞',
  'その他'
];

// 品詞ごとの色分け用
const PART_OF_SPEECH_COLORS: { [key: string]: { bg: string, text: string, border: string } } = {
  '名詞': { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  '動詞': { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200' },
  '形容詞': { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  '副詞': { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
  '代名詞': { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
  '前置詞': { bg: 'bg-sky-50', text: 'text-sky-600', border: 'border-sky-200' },
  '接続詞': { bg: 'bg-pink-50', text: 'text-pink-600', border: 'border-pink-200' },
  '助詞': { bg: 'bg-indigo-50', text: 'text-indigo-600', border: 'border-indigo-200' },
  'その他': { bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200' }
};

const DEFAULT_WORDS: Word[] = [
  {
    id: '1',
    vietnamese: 'muốn',
    japanese: '～したい',
    partOfSpeech: '動詞',
    exampleViet: 'Tôi muốn ăn phở.',
    exampleJap: '私はフォーを食べたいです。',
    createdAt: Date.now() - 50000
  },
  {
    id: '2',
    vietnamese: 'học',
    japanese: '勉強する、学ぶ',
    partOfSpeech: '動詞',
    exampleViet: 'Tôi học tiếng Việt.',
    exampleJap: '私はベトナム語を勉強します。',
    createdAt: Date.now() - 40000
  },
  {
    id: '3',
    vietnamese: 'ngon',
    japanese: '美味しい',
    partOfSpeech: '形容詞',
    exampleViet: 'Món ăn này rất ngon.',
    exampleJap: 'この料理はとても美味しいです。',
    createdAt: Date.now() - 30000
  },
  {
    id: '4',
    vietnamese: 'phở',
    japanese: 'フォー（米粉麺）',
    partOfSpeech: '名詞',
    exampleViet: 'Tôi thích ăn phở gà.',
    exampleJap: '私は鶏肉のフォーを食べるのが好きです。',
    createdAt: Date.now() - 20000
  },
  {
    id: '5',
    vietnamese: 'cám ơn',
    japanese: 'ありがとう',
    partOfSpeech: 'その他',
    exampleViet: 'Cám ơn bạn rất nhiều.',
    exampleJap: '本当にどうもありがとうございます。',
    createdAt: Date.now() - 10000
  }
];

// 配列のシャッフル関数 (Fisher-Yates)
const shuffleArray = <T,>(array: T[]): T[] => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// 例文を単語に分割する（記号を除去）
const getSentenceWords = (sentence: string): string[] => {
  if (!sentence) return [];
  return sentence
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, '') // 主要な記号を除去
    .split(/\s+/)
    .filter(w => w.trim().length > 0);
};

export default function App() {
  // ==========================================
  // 状態管理（States）
  // ==========================================
  const [words, setWords] = useState<Word[]>(() => {
    const saved = localStorage.getItem('vietcards_words');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse words from localStorage', e);
      }
    }
    return DEFAULT_WORDS;
  });

  const [currentTab, setCurrentTab] = useState<'card' | 'example' | 'sentence' | 'list'>('card');

  // 単語フィルタ (単語カード用)
  const [cardFilterPOS, setCardFilterPOS] = useState<string>('All');

  // 単語カードモード用
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardIsShuffled, setCardIsShuffled] = useState(false);
  const [cardOrder, setCardOrder] = useState<number[]>([]); // フィルタ後の単語の再生順インデックス

  // 例文暗記モード用
  const [exIndex, setExIndex] = useState(0);
  const [exFlipped, setExFlipped] = useState(false);
  const [exIsShuffled, setExIsShuffled] = useState(false);
  const [exOrder, setExOrder] = useState<number[]>([]); // 例文対象の単語の再生順インデックス

  // 文章並び替えモード用
  const [sentIndex, setSentIndex] = useState(0);
  const [sentIsShuffled, setSentIsShuffled] = useState(false);
  const [sentOrder, setSentOrder] = useState<number[]>([]); // 並び替え対象の再生順インデックス
  const [sentSelectedWords, setSentSelectedWords] = useState<string[]>([]); // ユーザーが選んだ単語
  const [sentOptions, setSentOptions] = useState<string[]>([]); // 選択肢
  const [sentIsChecked, setSentIsChecked] = useState(false); // 判定済みか
  const [sentIsCorrect, setSentIsCorrect] = useState(false); // 正解かどうか

  // 単語一覧・検索・編集/削除関連
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<Word | null>(null);

  // カスタム削除確認モーダル
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [wordToDelete, setWordToDelete] = useState<Word | null>(null);

  // フォーム用ステート
  const [formViet, setFormViet] = useState('');
  const [formJap, setFormJap] = useState('');
  const [formPOS, setFormPOS] = useState('名詞');
  const [formExViet, setFormExViet] = useState('');
  const [formExJap, setFormExJap] = useState('');
  const [formError, setFormError] = useState('');

  // ==========================================
  // localStorage 同期
  // ==========================================
  useEffect(() => {
    localStorage.setItem('vietcards_words', JSON.stringify(words));
  }, [words]);

  // ==========================================
  // 各モード用データの初期設定・監視
  // ==========================================

  // --- 1. 単語カード学習モードの順序管理 ---
  const filteredCardWords = words.filter(w => cardFilterPOS === 'All' || w.partOfSpeech === cardFilterPOS);

  useEffect(() => {
    const len = filteredCardWords.length;
    let order = Array.from({ length: len }, (_, i) => i);
    if (cardIsShuffled) {
      order = shuffleArray(order);
    }
    setCardOrder(order);
    setCardIndex(0);
    setCardFlipped(false);
  }, [cardFilterPOS, cardIsShuffled, words]); // 単語変更、フィルタ、シャッフル切り替え時に並びをリセット

  // --- 2. 例文暗記モードの順序管理 ---
  const wordsWithExample = words.filter(w => w.exampleViet && w.exampleJap);

  useEffect(() => {
    const len = wordsWithExample.length;
    let order = Array.from({ length: len }, (_, i) => i);
    if (exIsShuffled) {
      order = shuffleArray(order);
    }
    setExOrder(order);
    setExIndex(0);
    setExFlipped(false);
  }, [exIsShuffled, words]);

  // --- 3. 文章並び替えモードの順序管理 ---
  useEffect(() => {
    const len = wordsWithExample.length;
    let order = Array.from({ length: len }, (_, i) => i);
    if (sentIsShuffled) {
      order = shuffleArray(order);
    }
    setSentOrder(order);
    setSentIndex(0);
  }, [sentIsShuffled, words]);

  // 各モードの現在の表示対象を安全に解決（ステート同期のタイムラグを吸収）
  const currentCardWord = filteredCardWords[cardOrder[cardIndex]] || filteredCardWords[0] || null;
  const currentExWord = wordsWithExample[exOrder[exIndex]] || wordsWithExample[0] || null;
  const currentSentWord = wordsWithExample[sentOrder[sentIndex]] || wordsWithExample[0] || null;

  const initSentenceQuestion = (word: Word) => {
    if (!word || !word.exampleViet) return;
    const correctWords = getSentenceWords(word.exampleViet);
    // 選択肢をシャッフル
    setSentOptions(shuffleArray(correctWords));
    setSentSelectedWords([]);
    setSentIsChecked(false);
    setSentIsCorrect(false);
  };

  useEffect(() => {
    if (currentSentWord) {
      initSentenceQuestion(currentSentWord);
    }
  }, [sentIndex, sentOrder, currentSentWord?.id, currentSentWord?.exampleViet]);

  // ==========================================
  // ハンドラー (学習制御)
  // ==========================================

  // --- 単語カードモード ---
  const handleCardPrev = () => {
    setCardFlipped(false);
    setTimeout(() => {
      setCardIndex(prev => (prev === 0 ? cardOrder.length - 1 : prev - 1));
    }, 150);
  };

  const handleCardNext = () => {
    setCardFlipped(false);
    setTimeout(() => {
      setCardIndex(prev => (prev === cardOrder.length - 1 ? 0 : prev + 1));
    }, 150);
  };

  // --- 例文暗記モード ---
  const handleExPrev = () => {
    setExFlipped(false);
    setTimeout(() => {
      setExIndex(prev => (prev === 0 ? exOrder.length - 1 : prev - 1));
    }, 150);
  };

  const handleExNext = () => {
    setExFlipped(false);
    setTimeout(() => {
      setExIndex(prev => (prev === exOrder.length - 1 ? 0 : prev + 1));
    }, 150);
  };

  // --- 並び替えモード ---
  const handleSelectOption = (wordStr: string, optIdx: number) => {
    if (sentIsChecked) return;
    setSentSelectedWords(prev => [...prev, wordStr]);
    // 選択された選択肢を一時的にオプション配列から除外する（インデックスで一致させ消去）
    setSentOptions(prev => prev.filter((_, idx) => idx !== optIdx));
  };

  const handleDeselectWord = (wordStr: string, selIdx: number) => {
    if (sentIsChecked) return;
    // 組み立て中エリアから戻す
    setSentSelectedWords(prev => prev.filter((_, idx) => idx !== selIdx));
    setSentOptions(prev => [...prev, wordStr]);
  };

  const handleCheckSentence = () => {
    if (!currentSentWord || !currentSentWord.exampleViet) return;
    const correctWords = getSentenceWords(currentSentWord.exampleViet);
    
    // 正誤チェック（大文字小文字記号を無視して比較）
    const isCorrect = 
      sentSelectedWords.length === correctWords.length &&
      sentSelectedWords.every((word, idx) => word.toLowerCase() === correctWords[idx].toLowerCase());

    setSentIsCorrect(isCorrect);
    setSentIsChecked(true);
  };

  const handleSentPrev = () => {
    setSentIndex(prev => (prev === 0 ? sentOrder.length - 1 : prev - 1));
  };

  const handleSentNext = () => {
    setSentIndex(prev => (prev === sentOrder.length - 1 ? 0 : prev + 1));
  };

  const handleResetSentence = () => {
    if (currentSentWord) {
      initSentenceQuestion(currentSentWord);
    }
  };

  // ==========================================
  // 単語 CRUD ロジック
  // ==========================================
  const handleOpenAddModal = () => {
    setEditingWord(null);
    setFormViet('');
    setFormJap('');
    setFormPOS('名詞');
    setFormExViet('');
    setFormExJap('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (word: Word) => {
    setEditingWord(word);
    setFormViet(word.vietnamese);
    setFormJap(word.japanese);
    setFormPOS(word.partOfSpeech);
    setFormExViet(word.exampleViet || '');
    setFormExJap(word.exampleJap || '');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveWord = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formViet.trim()) {
      setFormError('ベトナム語を入力してください。');
      return;
    }
    if (!formJap.trim()) {
      setFormError('日本語訳を入力してください。');
      return;
    }
    if (!formPOS) {
      setFormError('品詞を選択してください。');
      return;
    }

    if (editingWord) {
      // 編集
      setWords(prev =>
        prev.map(w =>
          w.id === editingWord.id
            ? {
                ...w,
                vietnamese: formViet.trim(),
                japanese: formJap.trim(),
                partOfSpeech: formPOS,
                exampleViet: formExViet.trim() || undefined,
                exampleJap: formExJap.trim() || undefined
              }
            : w
        )
      );
    } else {
      // 新規追加
      const newWord: Word = {
        id: Date.now().toString(),
        vietnamese: formViet.trim(),
        japanese: formJap.trim(),
        partOfSpeech: formPOS,
        exampleViet: formExViet.trim() || undefined,
        exampleJap: formExJap.trim() || undefined,
        createdAt: Date.now()
      };
      setWords(prev => [newWord, ...prev]);
    }

    setIsModalOpen(false);
  };

  const handleConfirmDelete = (word: Word) => {
    setWordToDelete(word);
    setIsDeleteConfirmOpen(true);
  };

  const executeDeleteWord = () => {
    if (wordToDelete) {
      setWords(prev => prev.filter(w => w.id !== wordToDelete.id));
      setIsDeleteConfirmOpen(false);
      setWordToDelete(null);
    }
  };

  // 検索・フィルタリングされた単語一覧
  const searchedWords = words.filter(word => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      word.vietnamese.toLowerCase().includes(query) ||
      word.japanese.toLowerCase().includes(query) ||
      (word.exampleViet && word.exampleViet.toLowerCase().includes(query)) ||
      (word.exampleJap && word.exampleJap.toLowerCase().includes(query)) ||
      word.partOfSpeech.toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex flex-col h-full bg-gray-50 text-gray-900 pb-24 safe-bottom">
      {/* ==========================================
          ヘッダー (上部固定)
          ========================================== */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-red-600 to-red-500 text-white shadow-md px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-2xl">🇻🇳</span>
          <h1 className="text-xl font-black tracking-wider m-0 text-white">Vietango</h1>
        </div>
        <div className="bg-white/20 px-2.5 py-0.5 rounded-full text-xs font-semibold backdrop-blur-sm">
          {words.length} 語登録中
        </div>
      </header>

      {/* ==========================================
          メインコンテンツエリア
          ========================================== */}
      <main className="flex-1 overflow-y-auto px-4 py-4 max-w-md mx-auto w-full">
        {/* ==================== タブ: 1. 単語カード ==================== */}
        {currentTab === 'card' && (
          <div className="flex flex-col space-y-4 animate-fade-in">
            {/* 品詞フィルタ用の横スクロール可能なチップ */}
            <div className="flex overflow-x-auto py-1 -mx-4 px-4 space-x-2 scrollbar-none select-none">
              <button
                onClick={() => setCardFilterPOS('All')}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-all border ${
                  cardFilterPOS === 'All'
                    ? 'bg-red-500 border-red-500 text-white shadow-sm'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                すべて
              </button>
              {PART_OF_SPEECH_OPTIONS.map(pos => {
                const isSelected = cardFilterPOS === pos;
                const activeColors = PART_OF_SPEECH_COLORS[pos] || { bg: 'bg-red-500', text: 'text-white', border: 'border-red-500' };
                return (
                  <button
                    key={pos}
                    onClick={() => setCardFilterPOS(pos)}
                    className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                      isSelected
                        ? `${activeColors.bg} ${activeColors.text} border-red-400 font-extrabold shadow-sm ring-2 ring-red-400/30`
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {pos}
                  </button>
                );
              })}
            </div>

            {/* 進捗とシャッフル表示 */}
            <div className="flex justify-between items-center text-sm text-gray-500 px-1">
              <div>
                品詞: <span className="font-bold text-gray-800">{cardFilterPOS === 'All' ? 'すべて' : cardFilterPOS}</span>
              </div>
              <div className="font-medium bg-gray-100 px-2 py-0.5 rounded text-xs">
                {filteredCardWords.length > 0 ? cardIndex + 1 : 0} / {filteredCardWords.length}
              </div>
            </div>

            {/* 3Dカード */}
            {filteredCardWords.length > 0 ? (
              <div className="perspective-1000 w-full aspect-[4/3] max-w-sm mx-auto my-2 select-none">
                <div
                  onClick={() => setCardFlipped(!cardFlipped)}
                  className="w-full h-full relative duration-500 ease-out transform-style-3d cursor-pointer"
                  style={{
                    transform: cardFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                    transformStyle: 'preserve-3d'
                  }}
                >
                  {/* カード表面 */}
                  <div
                    className="absolute inset-0 w-full h-full bg-white rounded-2xl shadow-lg border border-gray-100 flex flex-col justify-between p-6 backface-hidden"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="flex justify-between items-start">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
                        PART_OF_SPEECH_COLORS[currentCardWord?.partOfSpeech]?.bg
                      } ${
                        PART_OF_SPEECH_COLORS[currentCardWord?.partOfSpeech]?.text
                      } ${
                        PART_OF_SPEECH_COLORS[currentCardWord?.partOfSpeech]?.border
                      }`}>
                        {currentCardWord?.partOfSpeech}
                      </span>
                      <span className="text-[10px] text-gray-400 font-semibold tracking-wider">表面</span>
                    </div>

                    <div className="text-center">
                      <div className="text-4xl font-extrabold text-gray-800 tracking-tight leading-normal break-words px-2">
                        {currentCardWord?.vietnamese}
                      </div>
                    </div>

                    <div className="text-center text-[10px] text-gray-400 flex items-center justify-center gap-1">
                      <RefreshCw size={10} /> タップして裏面を表示
                    </div>
                  </div>

                  {/* カード裏面 */}
                  <div
                    className="absolute inset-0 w-full h-full bg-red-50/70 rounded-2xl shadow-lg border border-red-100 flex flex-col justify-between p-6 backface-hidden"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)'
                    }}
                  >
                    <div className="flex justify-between items-start">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
                        PART_OF_SPEECH_COLORS[currentCardWord?.partOfSpeech]?.bg
                      } ${
                        PART_OF_SPEECH_COLORS[currentCardWord?.partOfSpeech]?.text
                      } ${
                        PART_OF_SPEECH_COLORS[currentCardWord?.partOfSpeech]?.border
                      }`}>
                        {currentCardWord?.partOfSpeech}
                      </span>
                      <span className="text-[10px] text-red-400 font-semibold tracking-wider">裏面</span>
                    </div>

                    <div className="text-center flex flex-col items-center justify-center flex-1">
                      <div className="text-3xl font-black text-red-600 tracking-wide break-words px-2 mb-2">
                        {currentCardWord?.japanese}
                      </div>
                      
                      {/* 例文が登録されていれば裏面でサポート */}
                      {currentCardWord?.exampleViet && (
                        <div className="mt-2 text-left bg-white/80 p-2 rounded-lg border border-red-100 max-w-full w-full">
                          <p className="text-xs font-bold text-gray-700 italic">Ex: {currentCardWord?.exampleViet}</p>
                          <p className="text-[10px] text-gray-500 mt-0.5">{currentCardWord?.exampleJap}</p>
                        </div>
                      )}
                    </div>

                    <div className="text-center text-[10px] text-gray-400 flex items-center justify-center gap-1">
                      <RefreshCw size={10} /> タップして表面を表示
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-8 border border-dashed border-gray-300 text-center my-8">
                <HelpCircle className="mx-auto text-gray-400 mb-2" size={40} />
                <p className="text-gray-600 font-semibold">対象の単語が登録されていません</p>
                <p className="text-xs text-gray-400 mt-1">「単語一覧」タブの右下の「＋」ボタンから追加してください。</p>
              </div>
            )}

            {/* 操作ボタン */}
            {filteredCardWords.length > 0 && (
              <div className="grid grid-cols-3 gap-3 pt-2">
                <button
                  onClick={handleCardPrev}
                  className="flex flex-col items-center justify-center py-2.5 bg-white border border-gray-200 active:scale-95 transition-transform rounded-xl shadow-sm text-gray-700 hover:bg-gray-50"
                >
                  <ChevronLeft size={20} />
                  <span className="text-[10px] font-bold mt-1">前へ</span>
                </button>
                <button
                  onClick={() => setCardIsShuffled(!cardIsShuffled)}
                  className={`flex flex-col items-center justify-center py-2.5 active:scale-95 transition-transform rounded-xl shadow-sm text-sm border font-bold ${
                    cardIsShuffled
                      ? 'bg-red-500 text-white border-red-500'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <Shuffle size={18} className={cardIsShuffled ? 'animate-pulse' : ''} />
                  <span className="text-[10px] mt-1">シャッフル</span>
                </button>
                <button
                  onClick={handleCardNext}
                  className="flex flex-col items-center justify-center py-2.5 bg-white border border-gray-200 active:scale-95 transition-transform rounded-xl shadow-sm text-gray-700 hover:bg-gray-50"
                >
                  <ChevronRight size={20} />
                  <span className="text-[10px] font-bold mt-1">次へ</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== タブ: 2. 例文暗記 ==================== */}
        {currentTab === 'example' && (
          <div className="flex flex-col space-y-4 animate-fade-in">
            <div className="flex justify-between items-center text-sm text-gray-500 px-1">
              <span className="font-bold text-gray-700">例文暗記モード</span>
              <div className="font-medium bg-gray-100 px-2 py-0.5 rounded text-xs">
                {wordsWithExample.length > 0 ? exIndex + 1 : 0} / {wordsWithExample.length}
              </div>
            </div>

            {wordsWithExample.length > 0 ? (
              <div className="perspective-1000 w-full aspect-[4/3] max-w-sm mx-auto my-2 select-none">
                <div
                  onClick={() => setExFlipped(!exFlipped)}
                  className="w-full h-full relative duration-500 ease-out transform-style-3d cursor-pointer"
                  style={{
                    transform: exFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                    transformStyle: 'preserve-3d'
                  }}
                >
                  {/* カード表面（ベトナム語例文） */}
                  <div
                    className="absolute inset-0 w-full h-full bg-white rounded-2xl shadow-lg border border-gray-100 flex flex-col justify-between p-6 backface-hidden"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="flex justify-between items-start">
                      <span className="px-2 py-0.5 bg-gray-100 border border-gray-200 rounded text-[10px] font-extrabold text-gray-500">
                        ベトナム語例文
                      </span>
                      <span className="text-[10px] text-gray-400 font-semibold tracking-wider">表面</span>
                    </div>

                    <div className="text-center px-2">
                      <div className="text-xl font-bold text-gray-800 leading-relaxed break-words">
                        {currentExWord?.exampleViet}
                      </div>
                      <div className="text-xs font-semibold text-gray-400 mt-3 inline-block bg-gray-50 px-2 py-1 rounded">
                        キーワード: <span className="text-red-500 font-bold">{currentExWord?.vietnamese}</span> ({currentExWord?.partOfSpeech})
                      </div>
                    </div>

                    <div className="text-center text-[10px] text-gray-400 flex items-center justify-center gap-1">
                      <RefreshCw size={10} /> タップして日本語訳を表示
                    </div>
                  </div>

                  {/* カード裏面（日本語例文訳） */}
                  <div
                    className="absolute inset-0 w-full h-full bg-red-50/70 rounded-2xl shadow-lg border border-red-100 flex flex-col justify-between p-6 backface-hidden"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)'
                    }}
                  >
                    <div className="flex justify-between items-start">
                      <span className="px-2 py-0.5 bg-red-100 border border-red-200 rounded text-[10px] font-extrabold text-red-600">
                        日本語例文訳
                      </span>
                      <span className="text-[10px] text-red-400 font-semibold tracking-wider">裏面</span>
                    </div>

                    <div className="text-center px-2 flex flex-col justify-center items-center flex-1">
                      <div className="text-lg font-bold text-red-600 leading-relaxed break-words">
                        {currentExWord?.exampleJap}
                      </div>
                      <div className="text-xs font-semibold text-gray-500 mt-4 bg-white px-2 py-1 rounded border border-red-100">
                        {currentExWord?.vietnamese} : {currentExWord?.japanese}
                      </div>
                    </div>

                    <div className="text-center text-[10px] text-gray-400 flex items-center justify-center gap-1">
                      <RefreshCw size={10} /> タップしてベトナム語を表示
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-8 border border-dashed border-gray-300 text-center my-8">
                <HelpCircle className="mx-auto text-gray-400 mb-2" size={40} />
                <p className="text-gray-600 font-semibold">例文が登録されている単語がありません</p>
                <p className="text-xs text-gray-400 mt-2">
                  例文暗記モードを使用するには、単語を登録または編集する際に「ベトナム語の例文」と「例文の日本語訳」を入力してください。
                </p>
              </div>
            )}

            {/* 操作ボタン */}
            {wordsWithExample.length > 0 && (
              <div className="grid grid-cols-3 gap-3 pt-2">
                <button
                  onClick={handleExPrev}
                  className="flex flex-col items-center justify-center py-2.5 bg-white border border-gray-200 active:scale-95 transition-transform rounded-xl shadow-sm text-gray-700 hover:bg-gray-50"
                >
                  <ChevronLeft size={20} />
                  <span className="text-[10px] font-bold mt-1">前へ</span>
                </button>
                <button
                  onClick={() => setExIsShuffled(!exIsShuffled)}
                  className={`flex flex-col items-center justify-center py-2.5 active:scale-95 transition-transform rounded-xl shadow-sm text-sm border font-bold ${
                    exIsShuffled
                      ? 'bg-red-500 text-white border-red-500'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <Shuffle size={18} className={exIsShuffled ? 'animate-pulse' : ''} />
                  <span className="text-[10px] mt-1">シャッフル</span>
                </button>
                <button
                  onClick={handleExNext}
                  className="flex flex-col items-center justify-center py-2.5 bg-white border border-gray-200 active:scale-95 transition-transform rounded-xl shadow-sm text-gray-700 hover:bg-gray-50"
                >
                  <ChevronRight size={20} />
                  <span className="text-[10px] font-bold mt-1">次へ</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== タブ: 3. 文章並び替え ==================== */}
        {currentTab === 'sentence' && (
          <div className="flex flex-col space-y-4 animate-fade-in">
            <div className="flex justify-between items-center text-sm text-gray-500 px-1">
              <span className="font-bold text-gray-700">文章並び替えモード</span>
              <div className="font-medium bg-gray-100 px-2 py-0.5 rounded text-xs">
                {wordsWithExample.length > 0 ? sentIndex + 1 : 0} / {wordsWithExample.length}
              </div>
            </div>

            {wordsWithExample.length > 0 && currentSentWord ? (
              <div className="flex flex-col space-y-4">
                {/* 問題カード */}
                <div className={`bg-white rounded-2xl p-5 shadow-sm border transition-all duration-300 ${
                  sentIsChecked
                    ? sentIsCorrect
                      ? 'border-emerald-300 bg-emerald-50/20'
                      : 'border-red-300 bg-red-50/20'
                    : 'border-gray-150'
                }`}>
                  <div className="flex justify-between items-center mb-3">
                    <span className="px-2 py-0.5 bg-red-50 border border-red-100 rounded text-[10px] font-extrabold text-red-600">
                      日本語訳
                    </span>
                    <span className="text-[10px] text-gray-400 font-semibold tracking-wider">問題</span>
                  </div>

                  <div className="text-center py-1">
                    <p className="text-base font-bold text-gray-800 leading-normal">
                      {currentSentWord.exampleJap}
                    </p>
                  </div>
                </div>

                {/* 組み立てエリア */}
                <div className={`min-h-[90px] bg-white rounded-2xl p-4 border border-dashed flex flex-wrap gap-2 items-center justify-center content-center transition-all ${
                  sentIsChecked
                    ? sentIsCorrect
                      ? 'border-emerald-400 bg-emerald-50/30'
                      : 'border-red-400 bg-red-50/30'
                    : 'border-gray-300 focus-within:border-red-400'
                }`}>
                  {sentSelectedWords.length === 0 ? (
                    <span className="text-xs text-gray-400 text-center font-medium">
                      下の単語を正しい順番でタップしてください
                    </span>
                  ) : (
                    sentSelectedWords.map((wordStr, sIdx) => (
                      <button
                        key={sIdx}
                        disabled={sentIsChecked}
                        onClick={() => handleDeselectWord(wordStr, sIdx)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm border flex items-center space-x-1 transition-all ${
                          sentIsChecked
                            ? sentIsCorrect
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : 'bg-red-100 text-red-800 border-red-200'
                            : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border-gray-200 active:scale-95'
                        }`}
                      >
                        <span>{wordStr}</span>
                        {!sentIsChecked && <span className="text-[10px] text-gray-400 ml-1">×</span>}
                      </button>
                    ))
                  )}
                </div>

                {/* 結果発表エリア */}
                {sentIsChecked && (
                  <div className={`p-4 rounded-xl border flex flex-col space-y-2 animate-fade-in ${
                    sentIsCorrect
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                  }`}>
                    <div className="flex items-center space-x-2 font-bold text-sm">
                      {sentIsCorrect ? (
                        <>
                          <Check className="text-emerald-600" size={18} />
                          <span>Chính xác! (正解です！🎉)</span>
                        </>
                      ) : (
                        <>
                          <X className="text-red-600" size={18} />
                          <span>Sai rồi... (違います😢)</span>
                        </>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500">正解：</p>
                      <p className="text-base font-extrabold text-gray-800 tracking-wide mt-0.5">
                        {currentSentWord.exampleViet}
                      </p>
                    </div>
                  </div>
                )}

                {/* 選択肢エリア */}
                {!sentIsChecked && (
                  <div className="bg-gray-100/50 p-4 rounded-2xl border border-gray-200 flex flex-wrap gap-2 items-center justify-center min-h-[80px]">
                    {sentOptions.length === 0 && sentSelectedWords.length > 0 ? (
                      <span className="text-xs text-gray-400 font-medium">すべての単語を選びました</span>
                    ) : (
                      sentOptions.map((wordStr, oIdx) => (
                        <button
                          key={oIdx}
                          onClick={() => handleSelectOption(wordStr, oIdx)}
                          className="px-3.5 py-2 bg-white text-gray-800 hover:bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold shadow-sm active:scale-95 transition-transform"
                        >
                          {wordStr}
                        </button>
                      ))
                    )}
                  </div>
                )}

                {/* 並び替え専用アクションボタン */}
                <div className="flex space-x-3 pt-1">
                  {sentSelectedWords.length > 0 && !sentIsChecked && (
                    <button
                      onClick={handleResetSentence}
                      className="flex-1 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl text-xs font-bold active:scale-95 transition-all shadow-sm border border-gray-300/50"
                    >
                      リセット
                    </button>
                  )}
                  {sentSelectedWords.length > 0 && !sentIsChecked && (
                    <button
                      onClick={handleCheckSentence}
                      className="flex-2 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-xl text-sm font-black active:scale-95 transition-all shadow-md"
                    >
                      判定する
                    </button>
                  )}
                </div>

                {/* ナビゲーション */}
                <div className="grid grid-cols-3 gap-3 pt-2">
                  <button
                    onClick={handleSentPrev}
                    className="flex flex-col items-center justify-center py-2.5 bg-white border border-gray-200 active:scale-95 transition-transform rounded-xl shadow-sm text-gray-700 hover:bg-gray-50"
                  >
                    <ChevronLeft size={20} />
                    <span className="text-[10px] font-bold mt-1">前へ</span>
                  </button>
                  <button
                    onClick={() => setSentIsShuffled(!sentIsShuffled)}
                    className={`flex flex-col items-center justify-center py-2.5 active:scale-95 transition-transform rounded-xl shadow-sm text-sm border font-bold ${
                      sentIsShuffled
                        ? 'bg-red-500 text-white border-red-500'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <Shuffle size={18} className={sentIsShuffled ? 'animate-pulse' : ''} />
                    <span className="text-[10px] mt-1">シャッフル</span>
                  </button>
                  <button
                    onClick={handleSentNext}
                    className="flex flex-col items-center justify-center py-2.5 bg-white border border-gray-200 active:scale-95 transition-transform rounded-xl shadow-sm text-gray-700 hover:bg-gray-50"
                  >
                    <ChevronRight size={20} />
                    <span className="text-[10px] font-bold mt-1">次へ</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-8 border border-dashed border-gray-300 text-center my-8">
                <HelpCircle className="mx-auto text-gray-400 mb-2" size={40} />
                <p className="text-gray-600 font-semibold">例文が登録されている単語がありません</p>
                <p className="text-xs text-gray-400 mt-2">
                  並び替えモードをプレイするには、単語を登録または編集する際に「ベトナム語の例文」と「例文の日本語訳」を入力してください。
                </p>
              </div>
            )}
          </div>
        )}

        {/* ==================== タブ: 4. 単語一覧 ==================== */}
        {currentTab === 'list' && (
          <div className="flex flex-col space-y-3 animate-fade-in">
            {/* 検索窓 */}
            <div className="relative">
              <input
                type="text"
                placeholder="単語、訳、例文で検索..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-red-400 transition-all shadow-sm"
              />
              <Search className="absolute left-3.5 top-3.5 text-gray-400" size={16} />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 p-0.5"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* 単語リスト */}
            {searchedWords.length > 0 ? (
              <div className="space-y-3 pb-12">
                {searchedWords.map(word => (
                  <div
                    key={word.id}
                    className="bg-white rounded-2xl p-4 border border-gray-150 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden"
                  >
                    {/* 品詞タグによる装飾 */}
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-red-500 to-orange-400"></div>
                    
                    <div className="flex justify-between items-start pl-2">
                      <div className="flex flex-col space-y-1 max-w-[70%]">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg font-black text-gray-800 tracking-wide break-all">
                            {word.vietnamese}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            PART_OF_SPEECH_COLORS[word.partOfSpeech]?.bg
                          } ${
                            PART_OF_SPEECH_COLORS[word.partOfSpeech]?.text
                          } ${
                            PART_OF_SPEECH_COLORS[word.partOfSpeech]?.border
                          }`}>
                            {word.partOfSpeech}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-red-600 break-all">
                          {word.japanese}
                        </span>
                      </div>

                      {/* 編集・削除ボタン */}
                      <div className="flex space-x-1">
                        <button
                          onClick={() => handleOpenEditModal(word)}
                          className="p-1.5 text-gray-500 hover:text-blue-500 active:scale-90 transition-transform bg-gray-50 hover:bg-blue-50 rounded-lg"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => handleConfirmDelete(word)}
                          className="p-1.5 text-gray-500 hover:text-red-500 active:scale-90 transition-transform bg-gray-50 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* 例文表示 (登録されている場合) */}
                    {word.exampleViet && (
                      <div className="mt-3 ml-2 pl-3 border-l-2 border-red-100 bg-gray-50/70 p-2 rounded-r-xl">
                        <p className="text-xs font-bold text-gray-700 italic break-all">Ex: {word.exampleViet}</p>
                        <p className="text-[10px] text-gray-500 mt-0.5 break-all">{word.exampleJap}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-8 border border-dashed border-gray-300 text-center my-6">
                <HelpCircle className="mx-auto text-gray-400 mb-2" size={36} />
                <p className="text-gray-600 font-semibold">該当する単語がありません</p>
                <p className="text-xs text-gray-400 mt-1">検索条件を変更するか、新規登録してください。</p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ==========================================
          新規登録/編集 モーダル
          ========================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-xs">
          {/* 下からスライドアップするシート風モーダル(スマホ向け) */}
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl max-h-[85vh] sm:max-h-none overflow-y-auto flex flex-col shadow-2xl animate-slide-up sm:animate-fade-in border-t border-gray-200">
            {/* モーダルヘッダー */}
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-base font-black text-gray-800 m-0">
                {editingWord ? '単語の編集' : '新しい単語の登録'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* モーダルフォーム */}
            <form onSubmit={handleSaveWord} className="p-5 flex-1 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl flex items-center space-x-2">
                  <AlertTriangle size={14} className="flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* ベトナム語 */}
              <div className="space-y-1">
                <label className="text-xs font-black text-gray-500 block">
                  ベトナム語 <span className="text-red-500 font-bold">*必須</span>
                </label>
                <input
                  type="text"
                  placeholder="例: muốn"
                  value={formViet}
                  onChange={e => setFormViet(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-red-400 transition-all font-semibold"
                />
              </div>

              {/* 日本語訳 */}
              <div className="space-y-1">
                <label className="text-xs font-black text-gray-500 block">
                  日本語訳 <span className="text-red-500 font-bold">*必須</span>
                </label>
                <input
                  type="text"
                  placeholder="例: ～したい"
                  value={formJap}
                  onChange={e => setFormJap(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-red-400 transition-all font-semibold"
                />
              </div>

              {/* 品詞 */}
              <div className="space-y-1">
                <label className="text-xs font-black text-gray-500 block">
                  品詞 <span className="text-red-500 font-bold">*必須</span>
                </label>
                <select
                  value={formPOS}
                  onChange={e => setFormPOS(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-red-400 transition-all font-semibold appearance-none"
                >
                  {PART_OF_SPEECH_OPTIONS.map(pos => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>

              {/* 例文 (ベトナム語) */}
              <div className="space-y-1">
                <label className="text-xs font-black text-gray-500 block">
                  ベトナム語の例文 <span className="text-gray-400 font-normal">(任意)</span>
                </label>
                <input
                  type="text"
                  placeholder="例: Tôi muốn ăn phở."
                  value={formExViet}
                  onChange={e => setFormExViet(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-red-400 transition-all italic font-medium"
                />
              </div>

              {/* 例文の日本語訳 */}
              <div className="space-y-1">
                <label className="text-xs font-black text-gray-500 block">
                  例文の日本語訳 <span className="text-gray-400 font-normal">(任意)</span>
                </label>
                <input
                  type="text"
                  placeholder="例: 私はフォーを食べたいです。"
                  value={formExJap}
                  onChange={e => setFormExJap(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-red-400 transition-all font-medium"
                />
              </div>

              {/* アクションボタン */}
              <div className="flex space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl text-sm font-bold active:scale-95 transition-transform"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-red-600 to-red-500 text-white hover:from-red-700 hover:to-red-600 rounded-xl text-sm font-black active:scale-95 transition-transform shadow-md"
                >
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          カスタム削除確認モーダル
          ========================================== */}
      {isDeleteConfirmOpen && wordToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-white max-w-xs w-full rounded-2xl p-5 shadow-2xl animate-fade-in border border-gray-150 text-center">
            <Trash2 className="mx-auto text-red-500 mb-3" size={32} />
            <h3 className="text-base font-black text-gray-800 mb-1">単語を削除しますか？</h3>
            <p className="text-xs text-gray-400 mb-4 px-1">
              「<span className="font-bold text-gray-700">{wordToDelete.vietnamese}</span>」の登録データを削除します。この操作は取り消せません。
            </p>
            <div className="flex space-x-2">
              <button
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="flex-1 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-xl text-xs font-bold active:scale-95 transition-transform"
              >
                いいえ
              </button>
              <button
                onClick={executeDeleteWord}
                className="flex-1 py-2 bg-red-500 text-white hover:bg-red-600 rounded-xl text-xs font-black active:scale-95 transition-transform shadow-sm"
              >
                はい、削除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          単語一覧の＋フローティングボタン (一覧タブでのみ表示)
          ========================================== */}
      {currentTab === 'list' && (
        <button
          onClick={handleOpenAddModal}
          className="fixed bottom-24 right-5 z-40 bg-gradient-to-r from-red-600 to-red-500 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform border-2 border-white"
        >
          <Plus size={28} />
        </button>
      )}

      {/* ==========================================
          ボトムナビゲーションバー (親指が届く下部固定)
          ========================================== */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 shadow-xl z-40 flex items-center justify-around py-2.5 pb-safe-bottom">
        <button
          onClick={() => setCurrentTab('card')}
          className={`flex flex-col items-center space-y-1 bg-transparent border-none outline-none ${
            currentTab === 'card' ? 'text-red-500 font-extrabold' : 'text-gray-400'
          }`}
        >
          <Layers size={20} />
          <span className="text-[10px]">単語カード</span>
        </button>

        <button
          onClick={() => setCurrentTab('example')}
          className={`flex flex-col items-center space-y-1 bg-transparent border-none outline-none ${
            currentTab === 'example' ? 'text-red-500 font-extrabold' : 'text-gray-400'
          }`}
        >
          <BookOpen size={20} />
          <span className="text-[10px]">例文暗記</span>
        </button>

        <button
          onClick={() => setCurrentTab('sentence')}
          className={`flex flex-col items-center space-y-1 bg-transparent border-none outline-none ${
            currentTab === 'sentence' ? 'text-red-500 font-extrabold' : 'text-gray-400'
          }`}
        >
          <ListOrdered size={20} />
          <span className="text-[10px]">並び替え</span>
        </button>

        <button
          onClick={() => setCurrentTab('list')}
          className={`flex flex-col items-center space-y-1 bg-transparent border-none outline-none ${
            currentTab === 'list' ? 'text-red-500 font-extrabold' : 'text-gray-400'
          }`}
        >
          <List size={20} />
          <span className="text-[10px]">単語一覧</span>
        </button>
      </nav>
    </div>
  )
}
