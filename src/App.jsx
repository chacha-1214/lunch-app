import React, { useMemo, useRef, useState } from 'react';

const STORAGE_KEY = 'team-lunch-planner-data-v3';
const PLAN_KEY = 'team-lunch-planner-plan-v3';
const DAYS = ['월', '화', '수', '목', '금'];

const seedRestaurants = [
  { name: '김밥천국 본사점', category: '분식', price: 8000, distance: '도보 3분', score: 4, notes: '빨리 나옴' },
  { name: '홍콩반점 역삼점', category: '중식', price: 9500, distance: '도보 7분', score: 5, notes: '짬뽕 인기' },
  { name: '순두부집 강남점', category: '한식', price: 9000, distance: '도보 4분', score: 5, notes: '비 오는 날 좋음' },
  { name: '샐러드팩토리 선릉점', category: '샐러드', price: 11000, distance: '도보 6분', score: 4, notes: '가볍게 먹기 좋음' },
  { name: '카레하우스 테헤란점', category: '일식', price: 10000, distance: '도보 5분', score: 4, notes: '회전 빠름' },
  { name: '버거워크 삼성점', category: '양식', price: 11500, distance: '도보 8분', score: 3, notes: '포장 가능' },
  { name: '국수마을 선릉점', category: '분식', price: 8500, distance: '도보 4분', score: 5, notes: '혼밥 편함' },
  { name: '제육대통령 역삼점', category: '한식', price: 10000, distance: '도보 6분', score: 5, notes: '양 많음' },
  { name: '오사카우동 강남점', category: '일식', price: 9500, distance: '도보 5분', score: 4, notes: '국물 메뉴 괜찮음' },
  { name: '마라타운 선릉점', category: '중식', price: 12000, distance: '도보 9분', score: 3, notes: '매운맛 조절 가능' },
  { name: '포메인 삼성점', category: '베트남식', price: 13000, distance: '도보 10분', score: 4, notes: '쌀국수 무난함' },
  { name: '타코랩 강남점', category: '멕시칸', price: 12500, distance: '도보 11분', score: 3, notes: '가끔 먹기 좋음' },
  { name: '비빔밥연구소 역삼점', category: '한식', price: 9500, distance: '도보 5분', score: 4, notes: '야채 많은 편' },
  { name: '돈카츠정 선릉점', category: '일식', price: 12000, distance: '도보 7분', score: 4, notes: '점심 세트 있음' },
  { name: '샌드위치데이 테헤란점', category: '샌드위치', price: 10500, distance: '도보 4분', score: 4, notes: '빨리 먹기 좋음' },
  { name: '화덕피자랩 삼성점', category: '양식', price: 14000, distance: '도보 12분', score: 3, notes: '여럿이 가기 좋음' },
  { name: '뚝배기마을 강남점', category: '한식', price: 9000, distance: '도보 5분', score: 5, notes: '뜨끈한 메뉴 많음' },
  { name: '텐동바 선릉점', category: '일식', price: 11000, distance: '도보 8분', score: 4, notes: '튀김 좋아하는 날 추천' },
  { name: '쌈밥정원 역삼점', category: '한식', price: 12000, distance: '도보 9분', score: 4, notes: '채소 반찬 다양함' },
  { name: '분짜하노이 테헤란점', category: '베트남식', price: 12500, distance: '도보 10분', score: 4, notes: '여름에 인기' }
];

const emptyForm = {
  name: '',
  category: '',
  price: '',
  distance: '',
  score: 4,
  notes: ''
};

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const hasHeader = /name\s*,\s*category\s*,\s*price/i.test(lines[0]);
  const rows = hasHeader ? lines.slice(1) : lines;
  return rows.map((line) => {
    const [name = '', category = '', price = '', distance = '', score = '4', notes = ''] = line.split(',');
    return normalizeRestaurant({ name, category, price, distance, score, notes });
  }).filter(Boolean);
}

function parseSlashLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name = '', category = '', price = '', distance = '', score = '4', notes = ''] = line.split('/').map((v) => v.trim());
      return normalizeRestaurant({ name, category, price, distance, score, notes });
    })
    .filter(Boolean);
}

function normalizeRestaurant(raw) {
  const name = String(raw.name || '').trim();
  const category = String(raw.category || '').trim();
  const price = Number(String(raw.price || '').replace(/[^0-9]/g, ''));
  const distance = String(raw.distance || '').trim();
  const score = Number(String(raw.score || '4').replace(/[^0-9.]/g, '')) || 4;
  const notes = String(raw.notes || '').trim();

  if (!name || !category || !price) return null;

  return {
    name,
    category,
    price,
    distance,
    score: Math.min(5, Math.max(1, score)),
    notes
  };
}

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString('ko-KR')}원`;
}

function exportCSV(rows) {
  const header = 'name,category,price,distance,score,notes';
  const body = rows.map((row) => [row.name, row.category, row.price, row.distance, row.score, row.notes]
    .map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','));
  return [header, ...body].join('\n');
}

function scoreRestaurant(restaurant, previous, usedCategories, budget) {
  let score = Number(restaurant.score || 3) * 25;
  score += Math.max(0, 18 - Math.floor(Number(restaurant.price || 0) / 1000));
  if (previous?.name === restaurant.name) score -= 120;
  if (previous?.category === restaurant.category) score -= 35;
  if (usedCategories.has(restaurant.category)) score -= 10;
  if (budget && Number(restaurant.price || 0) <= budget) score += 8;
  return score;
}

function App() {
  const fileRef = useRef(null);
  const [restaurants, setRestaurants] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return Array.isArray(saved) && saved.length ? saved : seedRestaurants;
    } catch {
      return seedRestaurants;
    }
  });
  const [weeklyPlan, setWeeklyPlan] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(PLAN_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [form, setForm] = useState(emptyForm);
  const [budget, setBudget] = useState('12000');
  const [bulkText, setBulkText] = useState('');
  const [todayPick, setTodayPick] = useState(null);
  const [message, setMessage] = useState('기본 샘플 식당 20개가 포함되어 있습니다. 필요하면 붙여넣기나 CSV 업로드로 추가 등록하세요.');

  const categories = useMemo(() => new Set(restaurants.map((r) => r.category)).size, [restaurants]);
  const averagePrice = useMemo(() => {
    if (!restaurants.length) return 0;
    return Math.round(restaurants.reduce((sum, row) => sum + Number(row.price || 0), 0) / restaurants.length);
  }, [restaurants]);

  const syncRestaurants = (next) => {
    setRestaurants(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const syncPlan = (next) => {
    setWeeklyPlan(next);
    localStorage.setItem(PLAN_KEY, JSON.stringify(next));
  };

  const addRestaurant = () => {
    const normalized = normalizeRestaurant(form);
    if (!normalized) {
      setMessage('식당명, 카테고리, 평균가격은 필수입니다.');
      return;
    }
    const next = [normalized, ...restaurants];
    syncRestaurants(next);
    setForm(emptyForm);
    setMessage(`${normalized.name} 추가 완료`);
  };

  const addBulkRestaurants = () => {
    const parsed = bulkText.includes(',') ? parseCSV(bulkText) : parseSlashLines(bulkText);
    if (!parsed.length) {
      setMessage('붙여넣은 내용에서 등록 가능한 식당 정보를 찾지 못했습니다.');
      return;
    }
    const deduped = [...parsed, ...restaurants].filter((row, index, arr) => {
      const key = `${row.name}-${row.category}`;
      return arr.findIndex((item) => `${item.name}-${item.category}` === key) === index;
    });
    syncRestaurants(deduped);
    setBulkText('');
    setMessage(`${parsed.length}개 식당을 한 번에 등록했습니다.`);
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCSV(text);
    if (!parsed.length) {
      setMessage('CSV에서 등록 가능한 데이터가 없습니다. 템플릿 형식을 확인해주세요.');
      return;
    }
    const next = [...parsed, ...restaurants].filter((row, index, arr) => {
      const key = `${row.name}-${row.category}`;
      return arr.findIndex((item) => `${item.name}-${item.category}` === key) === index;
    });
    syncRestaurants(next);
    setMessage(`CSV 업로드 완료: ${parsed.length}개 식당 추가`);
    event.target.value = '';
  };

  const recommendToday = () => {
    if (!restaurants.length) {
      setTodayPick(null);
      setMessage('먼저 식당을 등록해주세요.');
      return;
    }
    const numericBudget = Number(budget || 0);
    let pool = [...restaurants];
    if (numericBudget > 0) {
      pool = pool.filter((r) => Number(r.price || 0) <= numericBudget);
    }
    if (!pool.length) {
      setTodayPick(null);
      setMessage('현재 예산 조건에 맞는 식당이 없습니다.');
      return;
    }

    const previous = weeklyPlan[weeklyPlan.length - 1] || null;
    const usedCategories = new Set(weeklyPlan.map((row) => row.category));
    const ranked = pool.sort((a, b) => scoreRestaurant(b, previous, usedCategories, numericBudget) - scoreRestaurant(a, previous, usedCategories, numericBudget));
    const top = ranked.slice(0, Math.min(3, ranked.length));
    const picked = top[Math.floor(Math.random() * top.length)];
    setTodayPick({
      ...picked,
      reason: numericBudget > 0
        ? `예산 ${formatPrice(numericBudget)} 이하 후보 중 선호도와 최근 중복 회피 기준으로 추천`
        : '선호도와 최근 추천 중복 회피 기준으로 추천'
    });
    setMessage('오늘 점심 추천을 완료했습니다.');
  };

  const generateWeeklyPlan = () => {
    if (!restaurants.length) {
      syncPlan([]);
      setMessage('먼저 식당을 등록해주세요.');
      return;
    }
    const numericBudget = Number(budget || 0);
    let pool = [...restaurants];
    if (numericBudget > 0) {
      pool = pool.filter((r) => Number(r.price || 0) <= numericBudget);
    }
    if (!pool.length) {
      syncPlan([]);
      setMessage('예산 조건에 맞는 식당이 없어 주간 식단을 만들 수 없습니다.');
      return;
    }

    const usedNames = new Set();
    const usedCategories = new Set();
    const plan = DAYS.map((day, index, arr) => {
      const previous = index > 0 ? arr[index - 1]?.picked : null;
      const sorted = pool
        .filter((row) => !usedNames.has(row.name) || pool.length < 5)
        .sort((a, b) => scoreRestaurant(b, previous, usedCategories, numericBudget) - scoreRestaurant(a, previous, usedCategories, numericBudget));
      const picked = sorted[0] || pool[0];
      usedNames.add(picked.name);
      usedCategories.add(picked.category);
      return {
        day,
        picked,
        name: picked.name,
        category: picked.category,
        price: picked.price,
        distance: picked.distance,
        score: picked.score,
        notes: picked.notes,
        reason: previous?.category === picked.category
          ? '후보 수가 적어 카테고리 일부 중복 허용'
          : '직전 메뉴/카테고리 중복을 최대한 피해서 배치'
      };
    });
    syncPlan(plan);
    setTodayPick({ ...plan[0], reason: '이번 주 식단 기준 첫 번째 추천' });
    setMessage('월~금 식단을 생성했습니다.');
  };

  const removeRestaurant = (index) => {
    const next = restaurants.filter((_, idx) => idx !== index);
    syncRestaurants(next);
    setMessage('식당을 삭제했습니다.');
  };

  const resetAll = () => {
    syncRestaurants([]);
    syncPlan([]);
    setTodayPick(null);
    setBulkText('');
    setMessage('모든 데이터를 초기화했습니다.');
  };

  const loadSeed = () => {
    syncRestaurants(seedRestaurants);
    syncPlan([]);
    setTodayPick(null);
    setMessage('샘플 데이터를 불러왔습니다.');
  };

  const downloadCSV = () => {
    const blob = new Blob([exportCSV(restaurants)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'restaurants-export.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      <header className="hero-card">
        <div>
          <div className="eyebrow">팀 공유용 점심 추천 웹앱</div>
          <h1>점심 뭐먹지?</h1>
          <p>
            팀원이 같이 사용할 수 있게 React + Vite 구조로 잡아둔 버전입니다.
            기본 샘플 식당 20개가 바로 들어가 있고, 추가 식당은 <strong>한 줄 붙여넣기</strong>나 <strong>CSV 업로드</strong>로 한 번에 등록할 수 있게 해뒀어요.
          </p>
          <div className="hero-actions">
            <button className="primary" onClick={recommendToday}>오늘 점심 추천</button>
            <button className="secondary" onClick={generateWeeklyPlan}>월~금 식단 생성</button>
          </div>
        </div>
        <div className="stats-grid">
          <div className="stat-card"><span>{restaurants.length}</span><small>등록 식당 수</small></div>
          <div className="stat-card"><span>{categories}</span><small>카테고리 수</small></div>
          <div className="stat-card"><span>{formatPrice(averagePrice)}</span><small>평균 가격</small></div>
        </div>
      </header>

      <main className="layout-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>1) 식당 직접 추가</h2>
          </div>
          <div className="form-grid">
            <label>
              <span>식당명</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="예: 김밥천국 본사점" />
            </label>
            <label>
              <span>카테고리</span>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="예: 한식, 중식, 샐러드" />
            </label>
            <label>
              <span>평균 가격</span>
              <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="예: 9000" />
            </label>
            <label>
              <span>거리/도보시간</span>
              <input value={form.distance} onChange={(e) => setForm({ ...form, distance: e.target.value })} placeholder="예: 도보 5분" />
            </label>
            <label>
              <span>선호도</span>
              <select value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })}>
                <option value={5}>5</option>
                <option value={4}>4</option>
                <option value={3}>3</option>
                <option value={2}>2</option>
                <option value={1}>1</option>
              </select>
            </label>
            <label>
              <span>비고</span>
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="예: 빨리 나옴, 단체석 가능" />
            </label>
          </div>
          <div className="button-row">
            <button className="primary" onClick={addRestaurant}>식당 추가</button>
            <button className="ghost" onClick={loadSeed}>샘플 데이터</button>
            <button className="danger" onClick={resetAll}>전체 초기화</button>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>2) 한 번에 식당 등록</h2>
          </div>
          <p className="subtext">아래처럼 붙여넣으면 여러 개를 한 번에 등록합니다.</p>
          <div className="example-box">
            김밥천국 / 분식 / 8000 / 도보 3분 / 4 / 빨리 나옴\n
            홍콩반점 / 중식 / 9500 / 도보 7분 / 5 / 짬뽕 인기
          </div>
          <textarea
            className="bulk-box"
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="식당명 / 카테고리 / 평균가격 / 거리 / 선호도 / 비고 형식으로 여러 줄 붙여넣기"
          />
          <div className="button-row">
            <button className="primary" onClick={addBulkRestaurants}>붙여넣기 일괄 등록</button>
            <button className="ghost" onClick={() => fileRef.current?.click()}>CSV 업로드</button>
            <button className="secondary" onClick={downloadCSV}>현재 목록 CSV 내보내기</button>
            <input ref={fileRef} type="file" accept=".csv" hidden onChange={handleFileUpload} />
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>3) 추천 조건</h2>
          </div>
          <label>
            <span>예산 상한</span>
            <input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="예: 12000" />
          </label>
          <div className="today-card">
            <div className="today-label">오늘의 추천</div>
            {todayPick ? (
              <>
                <h3>{todayPick.name}</h3>
                <p>{todayPick.category} · {formatPrice(todayPick.price)} · {todayPick.distance || '거리 미입력'}</p>
                <small>{todayPick.reason}</small>
              </>
            ) : (
              <>
                <h3>아직 추천 전</h3>
                <p>식당을 등록한 뒤 버튼을 눌러주세요.</p>
              </>
            )}
          </div>
          <div className="message-box">{message}</div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>4) 주간 식단</h2>
          </div>
          <div className="plan-list">
            {weeklyPlan.length ? weeklyPlan.map((item) => (
              <div className="plan-item" key={`${item.day}-${item.name}`}>
                <div className="day-chip">{item.day}</div>
                <div>
                  <strong>{item.name}</strong>
                  <p>{item.category} · {formatPrice(item.price)} · {item.distance || '거리 미입력'}</p>
                  <small>{item.reason}</small>
                </div>
              </div>
            )) : <div className="empty">아직 생성된 주간 식단이 없습니다.</div>}
          </div>
        </section>
      </main>

      <section className="panel bottom-panel">
        <div className="panel-head">
          <h2>등록된 식당 목록</h2>
          <span className="subtext">총 {restaurants.length}개</span>
        </div>
        <div className="restaurant-list">
          {restaurants.length ? restaurants.map((row, index) => (
            <div className="restaurant-item" key={`${row.name}-${row.category}-${index}`}>
              <div>
                <strong>{row.name}</strong>
                <p>{row.category} · {formatPrice(row.price)} · {row.distance || '거리 미입력'}</p>
                <small>선호도 {row.score}/5 {row.notes ? `· ${row.notes}` : ''}</small>
              </div>
              <button className="danger" onClick={() => removeRestaurant(index)}>삭제</button>
            </div>
          )) : <div className="empty">아직 등록된 식당이 없습니다.</div>}
        </div>
      </section>
    </div>
  );
}

export default App;
