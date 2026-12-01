const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const crypto = require('crypto');

initializeApp();
const db = getFirestore();
const ADMIN_UIDS = new Set(['GmkW2KoNIIT10xfwTWhibU28d5j2']);
const REGION = 'europe-west1';

const ITEMS = {
  frame_cyan:{name:'Кибер-контур',slot:'frame',points:300,rub:29}, frame_violet:{name:'Аметист',slot:'frame',points:650,rub:59},
  frame_gold:{name:'Золотой пиксель',slot:'frame',points:1400,rub:119}, frame_glitch:{name:'Глитч',slot:'frame',points:1100,rub:99},
  frame_ember:{name:'Искра',slot:'frame',points:500,rub:49}, badge_star:{name:'Звезда Nexora',slot:'badge',points:250,rub:29},
  badge_crown:{name:'Корона',slot:'badge',points:900,rub:89}, badge_pixel:{name:'Пиксельный кот',slot:'badge',points:550,rub:49},
  badge_gamepad:{name:'Геймпад',slot:'badge',points:350,rub:35}, badge_dragon:{name:'Дракон',slot:'badge',points:1250,rub:109},
  badge_planet:{name:'Орбита',slot:'badge',points:450,rub:39}, badge_music:{name:'Ритм',slot:'badge',points:300,rub:29},
  badge_shield:{name:'Страж',slot:'badge',points:700,rub:69}, theme_aurora:{name:'Северное сияние',slot:'theme',points:850,rub:79},
  theme_midnight:{name:'Полночь',slot:'theme',points:400,rub:39}, theme_arcade:{name:'Аркадный зал',slot:'theme',points:950,rub:89},
  theme_forest:{name:'Киберлес',slot:'theme',points:600,rub:59}, theme_sunset:{name:'Закат',slot:'theme',points:650,rub:59},
  badge_code:{name:'Исходный код',slot:'badge',points:500,rub:49}, badge_comet:{name:'Комета',slot:'badge',points:800,rub:79}
};
const CASES = {
  starter:{name:'Пиксельный старт',points:180,rub:119,items:['frame_cyan','badge_star','badge_gamepad','theme_midnight']},
  neon:{name:'Неоновый импульс',points:420,rub:169,items:['frame_violet','badge_pixel','badge_planet','theme_aurora','badge_code']},
  legend:{name:'Легенды аркады',points:720,rub:229,items:['frame_ember','badge_dragon','badge_shield','theme_arcade','theme_forest']},
  royal:{name:'Nexora Premium',points:1100,rub:299,items:['frame_gold','frame_glitch','badge_crown','badge_comet','theme_sunset']}
};
const REWARDS = { daily_quiz:10, word_game:20, reaction:10, daily_wheel:8 };

function requireUser(request) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Войди в аккаунт.');
  return request.auth.uid;
}
function requireAdmin(request) {
  const uid = requireUser(request);
  if (!ADMIN_UIDS.has(uid)) throw new HttpsError('permission-denied', 'Недостаточно прав администратора.');
  return uid;
}
function cleanString(value, max = 180) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
function dayKey() { return new Date().toISOString().slice(0, 10); }
function monthKey() { return new Date().toISOString().slice(0, 7); }
function getCaseItems(caseId, owned) {
  const pack = CASES[caseId];
  if (!pack) throw new HttpsError('not-found', 'Кейс не найден.');
  return pack.items.filter(id => !owned.includes(id));
}

exports.awardArcadeReward = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request);
  const gameKey = cleanString(request.data && request.data.gameKey, 40);
  if (!Object.prototype.hasOwnProperty.call(REWARDS, gameKey)) throw new HttpsError('invalid-argument', 'Неизвестное испытание.');
  const reward = REWARDS[gameKey];
  const userRef = db.collection('users').doc(uid);
  const awardRef = db.collection('dailyArcadeAwards').doc(`${uid}_${dayKey()}_${gameKey}`);
  const scoreRef = db.collection('arcadeMonthlyScores').doc(monthKey()).collection('users').doc(uid);
  const ledgerRef = db.collection('economyLedger').doc();
  let result = { awarded: 0, alreadyClaimed: false, balance: 0 };
  await db.runTransaction(async (tx) => {
    const [userSnap, awardSnap, scoreSnap] = await Promise.all([tx.get(userRef), tx.get(awardRef), tx.get(scoreRef)]);
    if (!userSnap.exists) throw new HttpsError('failed-precondition', 'Профиль пользователя не найден.');
    const user = userSnap.data();
    const balance = Math.max(0, Number(user.arcadeBalance || 0));
    if (awardSnap.exists) { result = { awarded: 0, alreadyClaimed: true, balance }; return; }
    const oldScore = scoreSnap.exists ? scoreSnap.data() : {};
    const nextScore = {
      uid, username: cleanString(user.username || 'Игрок', 32), periodYear: new Date().getUTCFullYear(),
      periodMonth: new Date().getUTCMonth() + 1, points: Math.max(0, Number(oldScore.points || 0)) + reward,
      gamesPlayed: Math.max(0, Number(oldScore.gamesPlayed || 0)) + 1,
      bestReactionMs: oldScore.bestReactionMs == null ? null : oldScore.bestReactionMs,
      updatedAt: FieldValue.serverTimestamp()
    };
    tx.set(awardRef, { uid, gameKey, points: reward, day: dayKey(), createdAt: FieldValue.serverTimestamp() });
    tx.set(scoreRef, nextScore, { merge: true });
    tx.set(userRef, { arcadeBalance: balance + reward }, { merge: true });
    tx.set(ledgerRef, { uid, type: 'arcade_reward', gameKey, points: reward, balanceAfter: balance + reward, createdAt: FieldValue.serverTimestamp() });
    result = { awarded: reward, alreadyClaimed: false, balance: balance + reward };
  });
  return result;
});

exports.buyCosmeticWithPoints = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request), itemId = cleanString(request.data && request.data.itemId, 80), item = ITEMS[itemId];
  if (!item) throw new HttpsError('not-found', 'Предмет не найден.');
  const userRef = db.collection('users').doc(uid), lockRef = userRef.collection('economyLocks').doc(itemId);
  let balanceAfter = 0;
  await db.runTransaction(async (tx) => {
    const [userSnap, lockSnap] = await Promise.all([tx.get(userRef), tx.get(lockRef)]);
    if (!userSnap.exists) throw new HttpsError('failed-precondition', 'Профиль не найден.');
    if (lockSnap.exists) throw new HttpsError('already-exists', 'Этот предмет зарезервирован в ожидающем заказе.');
    const data = userSnap.data(), inv = Array.isArray(data.cosmeticsInventory) ? data.cosmeticsInventory : [];
    if (inv.includes(itemId)) throw new HttpsError('already-exists', 'Предмет уже есть в инвентаре.');
    const balance = Math.max(0, Number(data.arcadeBalance || 0));
    if (balance < item.points) throw new HttpsError('failed-precondition', 'Недостаточно очков.');
    balanceAfter = balance - item.points;
    tx.set(userRef, { arcadeBalance: balanceAfter, cosmeticsInventory: [...inv, itemId] }, { merge: true });
    tx.set(db.collection('economyLedger').doc(), { uid, type: 'points_purchase', itemId, points: -item.points, createdAt: FieldValue.serverTimestamp() });
  });
  return { balance: balanceAfter, itemId };
});

exports.openCaseWithPoints = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request), caseId = cleanString(request.data && request.data.caseId, 80), pack = CASES[caseId];
  if (!pack) throw new HttpsError('not-found', 'Кейс не найден.');
  const userRef = db.collection('users').doc(uid);
  let response = { balance: 0, itemIds: [], charged: 0 };
  await db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) throw new HttpsError('failed-precondition', 'Профиль не найден.');
    const data = userSnap.data(), inv = Array.isArray(data.cosmeticsInventory) ? data.cosmeticsInventory : [];
    const fresh = getCaseItems(caseId, inv);
    if (!fresh.length) throw new HttpsError('already-exists', 'Эта коллекция уже полностью собрана.');
    const lockRefs = fresh.map(id => userRef.collection('economyLocks').doc(id));
    const lockSnaps = await Promise.all(lockRefs.map(ref => tx.get(ref)));
    if (lockSnaps.some(s => s.exists)) throw new HttpsError('already-exists', 'Часть предметов зарезервирована в ожидающем денежном заказе.');
    const cost = Math.max(1, Math.ceil(pack.points * fresh.length / pack.items.length));
    const balance = Math.max(0, Number(data.arcadeBalance || 0));
    if (balance < cost) throw new HttpsError('failed-precondition', 'Недостаточно очков.');
    const nextInv = [...inv, ...fresh];
    tx.set(userRef, { arcadeBalance: balance - cost, cosmeticsInventory: nextInv }, { merge: true });
    tx.set(db.collection('economyLedger').doc(), { uid, type: 'case_points_open', caseId, itemIds: fresh, points: -cost, createdAt: FieldValue.serverTimestamp() });
    response = { balance: balance - cost, itemIds: fresh, charged: cost };
  });
  return response;
});

exports.equipCosmetic = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request), itemId = cleanString(request.data && request.data.itemId, 80), item = ITEMS[itemId];
  if (!item) throw new HttpsError('not-found', 'Предмет не найден.');
  const userRef = db.collection('users').doc(uid);
  await db.runTransaction(async tx => {
    const snap = await tx.get(userRef); if (!snap.exists) throw new HttpsError('not-found', 'Профиль не найден.');
    const data = snap.data(), inv = Array.isArray(data.cosmeticsInventory) ? data.cosmeticsInventory : [];
    if (!inv.includes(itemId)) throw new HttpsError('permission-denied', 'Сначала получи этот предмет.');
    const equipped = { ...(data.equippedCosmetics || {}), [item.slot]: itemId };
    tx.set(userRef, { equippedCosmetics: equipped }, { merge: true });
  });
  return { ok: true };
});

exports.unequipCosmetic = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request), slot = cleanString(request.data && request.data.slot, 20);
  if (!['frame', 'badge', 'theme'].includes(slot)) throw new HttpsError('invalid-argument', 'Недопустимый слот.');
  const userRef = db.collection('users').doc(uid);
  await db.runTransaction(async tx => {
    const snap = await tx.get(userRef); if (!snap.exists) throw new HttpsError('not-found', 'Профиль не найден.');
    const equipped = { ...(snap.data().equippedCosmetics || {}) }; delete equipped[slot];
    tx.set(userRef, { equippedCosmetics: equipped }, { merge: true });
  });
  return { ok: true };
});

exports.createPaidEconomyOrder = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request), kind = cleanString(request.data && request.data.kind, 20), productId = cleanString(request.data && request.data.productId, 80);
  const product = kind === 'cosmetic' ? ITEMS[productId] : kind === 'case' ? CASES[productId] : null;
  if (!product) throw new HttpsError('not-found', 'Товар не найден.');
  const userRef = db.collection('users').doc(uid), orderRef = db.collection('economyOrders').doc();
  const paymentCode = `NX-${uid.slice(0, 5).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  let grantItemIds = [];
  await db.runTransaction(async tx => {
    const userSnap = await tx.get(userRef); if (!userSnap.exists) throw new HttpsError('not-found', 'Профиль не найден.');
    const inv = Array.isArray(userSnap.data().cosmeticsInventory) ? userSnap.data().cosmeticsInventory : [];
    grantItemIds = kind === 'cosmetic' ? [productId] : getCaseItems(productId, inv);
    if (!grantItemIds.length) throw new HttpsError('already-exists', 'Все предметы этого кейса уже собраны.');
    if (kind === 'cosmetic' && inv.includes(productId)) throw new HttpsError('already-exists', 'Этот предмет уже есть.');
    const lockRefs = grantItemIds.map(id => userRef.collection('economyLocks').doc(id));
    const lockSnaps = await Promise.all(lockRefs.map(ref => tx.get(ref)));
    if (lockSnaps.some(s => s.exists)) throw new HttpsError('already-exists', 'Для одного из предметов уже есть ожидающий заказ.');
    for (let i = 0; i < lockRefs.length; i++) tx.create(lockRefs[i], { orderId: orderRef.id, createdAt: FieldValue.serverTimestamp() });
    tx.create(orderRef, {
      userId: uid, kind, productId, productName: product.name, amount: product.rub,
      paymentCode, status: 'pending', grantItemIds, createdAt: FieldValue.serverTimestamp(),
      provider: 'DonationAlerts', paymentVerifiedAt: null, reviewedBy: null
    });
  });
  return { orderId: orderRef.id, paymentCode, amount: product.rub, productName: product.name };
});

exports.listMyEconomyOrders = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request);
  const snap = await db.collection('economyOrders').where('userId', '==', uid).orderBy('createdAt', 'desc').limit(25).get();
  return { orders: snap.docs.map(d => { const o = d.data(); return { id: d.id, kind: o.kind, productId: o.productId, productName: o.productName, amount: o.amount, paymentCode: o.paymentCode, status: o.status, grantedItemIds: Array.isArray(o.grantedItemIds) ? o.grantedItemIds : [] }; }) };
});

exports.cancelMyEconomyOrder = onCall({ region: REGION }, async (request) => {
  const uid = requireUser(request), orderId = cleanString(request.data && request.data.orderId, 120);
  if (!orderId) throw new HttpsError('invalid-argument', 'Не указан заказ.');
  const orderRef = db.collection('economyOrders').doc(orderId);
  await db.runTransaction(async tx => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists || orderSnap.data().userId !== uid) throw new HttpsError('not-found', 'Заказ не найден.');
    const order = orderSnap.data();
    if (order.status !== 'pending') throw new HttpsError('failed-precondition', 'Можно отменить только ожидающий заказ.');
    const userRef = db.collection('users').doc(uid);
    const ids = Array.isArray(order.grantItemIds) ? order.grantItemIds : [];
    const lockRefs = ids.map(id => userRef.collection('economyLocks').doc(id));
    const locks = await Promise.all(lockRefs.map(ref => tx.get(ref)));
    tx.update(orderRef, { status: 'cancelled', cancelledAt: FieldValue.serverTimestamp() });
    locks.forEach((snap, i) => { if (snap.exists && snap.data().orderId === orderId) tx.delete(lockRefs[i]); });
  });
  return { ok: true };
});

exports.adminListEconomyOrders = onCall({ region: REGION }, async (request) => {
  requireAdmin(request);
  const snap = await db.collection('economyOrders').where('status', '==', 'pending').orderBy('createdAt', 'asc').limit(100).get();
  return { orders: snap.docs.map(d => { const o = d.data(); return { id: d.id, userId: o.userId, productId: o.productId, productName: o.productName, amount: o.amount, paymentCode: o.paymentCode, status: o.status }; }) };
});

exports.adminReviewEconomyOrder = onCall({ region: REGION }, async (request) => {
  const adminUid = requireAdmin(request), orderId = cleanString(request.data && request.data.orderId, 120), decision = cleanString(request.data && request.data.decision, 20);
  if (!orderId || !['approve', 'reject'].includes(decision)) throw new HttpsError('invalid-argument', 'Некорректное действие.');
  const orderRef = db.collection('economyOrders').doc(orderId);
  await db.runTransaction(async tx => {
    const orderSnap = await tx.get(orderRef); if (!orderSnap.exists) throw new HttpsError('not-found', 'Заказ не найден.');
    const order = orderSnap.data(); if (order.status !== 'pending') throw new HttpsError('failed-precondition', 'Заказ уже обработан.');
    const userRef = db.collection('users').doc(order.userId), userSnap = await tx.get(userRef);
    if (!userSnap.exists) throw new HttpsError('not-found', 'Профиль покупателя не найден.');
    const itemIds = Array.isArray(order.grantItemIds) ? order.grantItemIds : [];
    const lockRefs = itemIds.map(id => userRef.collection('economyLocks').doc(id));
    const lockSnaps = await Promise.all(lockRefs.map(ref => tx.get(ref)));
    if (decision === 'approve') {
      if (lockSnaps.some(s => !s.exists || s.data().orderId !== orderId)) throw new HttpsError('aborted', 'Резерв предметов заказа потерян. Нужна ручная проверка.');
      const inv = Array.isArray(userSnap.data().cosmeticsInventory) ? userSnap.data().cosmeticsInventory : [];
      const fresh = itemIds.filter(id => !inv.includes(id));
      if (!fresh.length) throw new HttpsError('already-exists', 'Все предметы уже находятся в инвентаре. Проверь платёж и оформи возврат вручную.');
      tx.set(userRef, { cosmeticsInventory: [...inv, ...fresh] }, { merge: true });
      tx.update(orderRef, { status: 'fulfilled', grantedItemIds: fresh, reviewedBy: adminUid, paymentVerifiedAt: FieldValue.serverTimestamp(), reviewedAt: FieldValue.serverTimestamp() });
      tx.set(db.collection('economyLedger').doc(), { uid: order.userId, adminUid, type: 'paid_order_fulfilled', orderId, amount: order.amount, itemIds: fresh, createdAt: FieldValue.serverTimestamp() });
    } else {
      tx.update(orderRef, { status: 'rejected', reviewedBy: adminUid, reviewedAt: FieldValue.serverTimestamp() });
    }
    lockRefs.forEach(ref => tx.delete(ref));
  });
  return { ok: true };
});

exports.adminAdjustArcadePoints = onCall({ region: REGION }, async (request) => {
  const adminUid = requireAdmin(request), uid = cleanString(request.data && request.data.uid, 128), amount = Number(request.data && request.data.amount), reason = cleanString(request.data && request.data.reason, 180);
  if (!uid || !Number.isSafeInteger(amount) || amount === 0 || Math.abs(amount) > 100000 || !reason) throw new HttpsError('invalid-argument', 'Укажи UID, целое изменение очков и причину.');
  const userRef = db.collection('users').doc(uid), ledgerRef = db.collection('economyLedger').doc();
  let balance = 0;
  await db.runTransaction(async tx => {
    const snap = await tx.get(userRef); if (!snap.exists) throw new HttpsError('not-found', 'Пользователь не найден.');
    balance = Math.max(0, Number(snap.data().arcadeBalance || 0) + amount);
    if (amount < 0 && balance === 0 && Number(snap.data().arcadeBalance || 0) + amount < 0) throw new HttpsError('failed-precondition', 'Нельзя списать больше очков, чем есть на балансе.');
    tx.set(userRef, { arcadeBalance: balance }, { merge: true });
    tx.create(ledgerRef, { uid, adminUid, type: 'admin_adjustment', amount, balanceAfter: balance, reason, createdAt: FieldValue.serverTimestamp() });
  });
  return { balance };
});

