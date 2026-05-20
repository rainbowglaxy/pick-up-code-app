'use strict';

exports.main = async (event, context) => {
  let body = event.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) {}
  }
  if (body && typeof body.body === 'string') {
    try { body = JSON.parse(body.body); } catch (e) {}
  }

  if (!body || !body.LogisticCode) {
    return { EBusinessID: '', UpdateTime: new Date().toISOString().replace('T', ' ').slice(0, 19), Success: false, Reason: '无效数据' };
  }

  const db = uniCloud.database();
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);

  const record = {
    logisticCode: body.LogisticCode,
    shipperCode: body.ShipperCode || '',
    pickUpCode: body.PickUpCode || '',
    pickUpAddress: body.PickUpAddress || '',
    pickUpStation: body.PickUpStation || '',
    updateTime: now,
  };

  const exist = await db.collection('pickup_codes').where({ logisticCode: body.LogisticCode }).limit(1).get();
  if (exist.data && exist.data.length > 0) {
    await db.collection('pickup_codes').doc(exist.data[0]._id).update(record);
  } else {
    await db.collection('pickup_codes').add(record);
  }

  return { EBusinessID: body.EBusinessID || '', UpdateTime: now, Success: true, Reason: '' };
};
