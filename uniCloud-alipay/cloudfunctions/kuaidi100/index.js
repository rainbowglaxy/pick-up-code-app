'use strict';

const crypto = require('crypto');

const EBusinessID = '1921556';
const AppKey = 'dd1f9f89-9891-4f12-9997-00a36468006e';
const PICKUP_URL = 'https://api.kdniao.com/api/dist/pickupcode';
const CALLBACK_URL = 'https://env-00jy6bb37a7f.dev-hz.cloudbasefunction.cn/kdniao-callback';

function calcSign(dataStr) {
  const md5Hex = crypto.createHash('md5').update(dataStr + AppKey).digest('hex');
  return Buffer.from(md5Hex).toString('base64');
}

async function callKDNiao(requestType, requestData) {
  const axios = require('axios');
  const dataStr = JSON.stringify(requestData);
  const dataSign = calcSign(dataStr);
  const formBody = 'EBusinessID=' + EBusinessID +
    '&RequestType=' + requestType +
    '&RequestData=' + encodeURIComponent(dataStr) +
    '&DataSign=' + dataSign +
    '&DataType=2';
  const resp = await axios.post(PICKUP_URL, formBody, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 15000,
  });
  return resp.data;
}

const UA_TO_KDN = {
  'shentong': 'STO', 'yuantong': 'YTO', 'yunda': 'YD',
  'zhongtong': 'ZTO', 'jitu': 'JTSD', 'sf': 'SF',
  'jd': 'JD', 'ems': 'EMS', 'debang': 'DBL',
  'sfbest': 'SF', 'cainiao': 'CNDIAO', 'fengchao': 'FC',
};

const CARRIER_MAP = {
  'shentong': 'STO', 'yuantong': 'YTO', 'yunda': 'YD',
  'zhongtong': 'ZTO', 'jitu': 'JTSD', 'sf': 'SF',
  'jd': 'JD', 'ems': 'EMS', 'debang': 'DBL',
};

const CARRIER_NAME = {
  'STO': '申通快递', 'YTO': '圆通速递', 'YD': '韵达快递',
  'ZTO': '中通快递', 'JTSD': '极兔速递', 'SF': '顺丰速运',
  'JD': '京东快递', 'EMS': 'EMS', 'DBL': '德邦快递',
};

async function identifyCarrier(logisticCode) {
  try {
    const axios = require('axios');
    const resp = await axios.get('https://uapis.cn/api/v1/misc/tracking/detect', {
      params: { tracking_number: logisticCode },
      headers: { 'Authorization': 'Bearer uapi-ocucopupSEm291RJrqfYdcpB-w2i6UbI_ycnfnwj' },
      timeout: 10000,
    });
    if (resp.data.carrier_code) {
      return UA_TO_KDN[resp.data.carrier_code] || resp.data.carrier_code.toUpperCase();
    }
  } catch (e) {
    console.log('Uapis识别异常:', e.message);
  }
  return null;
}

exports.main = async (event, context) => {
  const { logisticCode, receiverMobile, action } = event;

  if (!logisticCode) {
    return { code: -1, message: '请输入运单号' };
  }

  // 物流轨迹查询（Uapis API）
  if (action === 'tracking') {
    const axios = require('axios');
    const params = { tracking_number: logisticCode };
    if (event.phone) params.phone = event.phone;
    if (event.carrierCode) params.carrier_code = event.carrierCode;

    try {
      const resp = await axios.get('https://uapis.cn/api/v1/misc/tracking/query', {
        params,
        headers: { 'Authorization': 'Bearer uapi-ocucopupSEm291RJrqfYdcpB-w2i6UbI_ycnfnwj' },
        timeout: 15000,
      });
      return { code: 0, data: resp.data };
    } catch (e) {
      if (e.response && e.response.status === 404) {
        return { code: -1, message: e.response.data?.message || '暂无物流信息' };
      }
      return { code: -1, message: '查询失败' };
    }
  }

  // 取件码查询（快递鸟 API）
  let code = event.shipperCode;
  if (!code && event.carrierCode) {
    code = CARRIER_MAP[event.carrierCode] || event.carrierCode.toUpperCase();
  }
  if (!code) {
    code = await identifyCarrier(logisticCode);
    if (!code) return { code: -1, message: '无法识别快递公司，请手动选择' };
  }

  const requestData = { ShipperCode: code, LogisticCode: logisticCode };
  if (receiverMobile) requestData.ReceiverMobile = receiverMobile;
  requestData.CallbackUrl = CALLBACK_URL;

  try {
    // 1. 订阅（带回调地址）
    try {
      const sub = await callKDNiao('6019', requestData);
      console.log('订阅:', JSON.stringify(sub));
    } catch (e) {
      console.log('订阅异常:', e.message);
    }

    // 2. 查询快递鸟
    const result = await callKDNiao('6020', requestData);
    if (result.Success && result.PickUpCode) {
      return {
        code: 0,
        data: {
          pickUpCode: result.PickUpCode,
          pickUpAddress: result.PickUpAddress || '',
          pickUpStation: result.PickUpStation || '',
          logisticCode: result.LogisticCode || logisticCode,
          shipperCode: result.ShipperCode || code,
          carrierName: CARRIER_NAME[result.ShipperCode || code] || result.ShipperCode || code,
        }
      };
    }

    // 3. 查本地数据库（等待推送）
    const db = uniCloud.database();
    const record = await db.collection('pickup_codes').where({ logisticCode }).limit(1).get();
    if (record.data && record.data.length > 0 && record.data[0].pickUpCode) {
      const d = record.data[0];
      return {
        code: 0,
        data: {
          pickUpCode: d.pickUpCode,
          pickUpAddress: d.pickUpAddress || '',
          pickUpStation: d.pickUpStation || '',
          logisticCode: d.logisticCode,
          shipperCode: d.shipperCode || code,
          carrierName: CARRIER_NAME[d.shipperCode || code] || d.shipperCode || code,
        }
      };
    }

    return { code: -1, message: '暂无取件码，包裹可能还未入驿站' };
  } catch (e) {
    console.log('请求异常:', e.message);
    return { code: -1, message: '查询超时，请稍后重试' };
  }
};
