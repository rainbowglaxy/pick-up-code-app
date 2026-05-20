<template>
  <view class="query-page">
    <!-- 标题栏 -->
    <view class="nav-bar">
      <view class="nav-back" @click="goBack">
        <uni-icons type="left" size="20" color="#fff"></uni-icons>
      </view>
      <text class="nav-title">查快递</text>
      <view class="nav-placeholder"></view>
    </view>

    <!-- 快递公司列表 -->
    <view class="section-title">
      <text>选择快递公司查询</text>
    </view>
    <view class="company-list">
      <view
        class="company-item"
        v-for="item in companies"
        :key="item.name"
        @click="openCompany(item)"
      >
        <view class="company-icon" :style="{ backgroundColor: item.color }">
          {{ item.icon }}
        </view>
        <view class="company-body">
          <text class="company-name">{{ item.name }}</text>
          <text class="company-hint">{{ item.hint }}</text>
        </view>
        <uni-icons type="right" size="16" color="#ccc"></uni-icons>
      </view>
    </view>

    <!-- 取件码查询 -->
    <view class="section-title">
      <text>取件码查询</text>
    </view>
    <view class="track-query">
      <view class="track-input-row">
        <input
          class="track-input"
          v-model="trackingNo"
          type="text"
          placeholder="输入运单号"
          maxlength="30"
        />
        <button class="btn-track" :disabled="tracking" @click="doPickupQuery">
          {{ tracking ? '查询中...' : '查询' }}
        </button>
      </view>
      <view class="track-input-row" style="margin-top: 16rpx;">
        <picker :range="carrierOptions" :value="carrierIndex" @change="onCarrierChange" class="carrier-picker">
          <view class="carrier-select">{{ carrierOptions[carrierIndex] }}</view>
        </picker>
        <input
          class="track-input flex-input"
          v-model="receiverPhone"
          type="number"
          placeholder="收件人手机号（可选）"
          maxlength="11"
        />
      </view>

      <!-- 取件码结果 -->
      <view v-if="pickupResult" class="pickup-result">
        <view class="pickup-code-big">{{ pickupResult.pickUpCode }}</view>
        <view class="pickup-info-list">
          <view class="pickup-info-item" v-if="pickupResult.pickUpStation">
            <uni-icons type="shop" size="16" color="#1673ff"></uni-icons>
            <text>{{ pickupResult.pickUpStation }}</text>
          </view>
          <view class="pickup-info-item" v-if="pickupResult.pickUpAddress">
            <uni-icons type="location" size="16" color="#1673ff"></uni-icons>
            <text>{{ pickupResult.pickUpAddress }}</text>
          </view>
          <view class="pickup-info-item">
            <uni-icons type="paperplane" size="16" color="#1673ff"></uni-icons>
            <text>{{ pickupResult.logisticCode }} {{ getCarrierName(pickupResult.shipperCode) }}</text>
          </view>
        </view>
        <button class="btn-import-track" @click="importPickupResult">导入到取件列表</button>
      </view>
    </view>

    <!-- 物流轨迹查询 -->
    <view class="section-title">
      <text>物流轨迹查询</text>
    </view>
    <view class="track-query">
      <view class="track-input-row">
        <input
          class="track-input"
          v-model="logisticsNo"
          type="text"
          placeholder="输入运单号查物流"
          maxlength="30"
        />
        <button class="btn-track" :disabled="logisticsLoading" @click="doTrackQuery">
          {{ logisticsLoading ? '查询中...' : '查物流' }}
        </button>
      </view>

      <!-- 物流轨迹结果 -->
      <view v-if="trackResult" class="logistics-result">
        <view class="logistics-header">
          <text class="logistics-company">{{ trackResult.carrier_name }}</text>
          <text class="logistics-status" :class="'status-' + trackResult.status_code">{{ trackResult.status }}</text>
        </view>
        <view class="logistics-no">{{ trackResult.tracking_number }}</view>
        <view class="logistics-timeline" v-if="trackResult.tracks && trackResult.tracks.length">
          <view
            v-for="(t, i) in trackResult.tracks"
            :key="i"
            class="timeline-item"
            :class="{ 'timeline-last': i === 0 }"
          >
            <view class="timeline-dot-line">
              <view class="timeline-dot" :class="{ 'timeline-dot-active': i === 0 }"></view>
              <view v-if="i < trackResult.tracks.length - 1" class="timeline-line"></view>
            </view>
            <view class="timeline-content">
              <text class="timeline-text" :class="{ 'timeline-text-active': i === 0 }">{{ t.context }}</text>
              <text class="timeline-time">{{ t.time }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 取件码识别 -->
    <view class="section-title">
      <text>取件码识别</text>
    </view>
    <view class="detect-section">
      <view class="detect-card" @click="readSms">
        <uni-icons type="chat" size="24" color="#1673ff"></uni-icons>
        <view class="detect-text">
          <text class="detect-title">读取短信</text>
          <text class="detect-desc">自动读取手机短信，识别取件码</text>
        </view>
        <uni-icons type="right" size="16" color="#ccc"></uni-icons>
      </view>
      <view class="detect-card" @click="doPaste">
        <uni-icons type="paperclip" size="24" color="#1673ff"></uni-icons>
        <view class="detect-text">
          <text class="detect-title">粘贴短信</text>
          <text class="detect-desc">复制短信内容后点击这里粘贴</text>
        </view>
        <uni-icons type="right" size="16" color="#ccc"></uni-icons>
      </view>
    </view>

    <!-- 解析结果 -->
    <view v-if="parsed.length > 0" class="result-section">
      <view v-for="(item, i) in parsed" :key="i" class="parsed-item">
        <view class="parsed-platform" :style="{ backgroundColor: item.color }">
          {{ item.platformName }}
        </view>
        <view class="parsed-body">
          <text class="parsed-code">{{ item.code }}</text>
          <view class="parsed-loc-row" v-if="item.location">
            <uni-icons type="location" size="14" color="#999"></uni-icons>
            <text class="parsed-loc">{{ item.location }}</text>
          </view>
        </view>
      </view>
      <button class="btn-import" @click="doImport">导入到取件列表</button>
    </view>

    <view v-if="parseError" class="parse-error">{{ parseError }}</view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      companies: [
        { name: '菜鸟驿站', hint: '淘宝 / 天猫 / 闲鱼包裹', icon: ' ', color: '#FF6A00', url: 'https://express.cainiao.com/query-mail.html' },
        { name: '京东快递', hint: '京东商城包裹', icon: ' ', color: '#E2231A', url: 'https://m.jd.com/' },
        { name: '顺丰速运', hint: '顺丰快递包裹', icon: '✈️', color: '#333', url: 'https://www.sf-express.com/chn/sc/waybill/list' },
        { name: '中通快递', hint: '中通快递包裹', icon: ' ', color: '#2D8CF0', url: 'https://m.zto.com/' },
        { name: '圆通速递', hint: '圆通快递包裹', icon: ' ', color: '#D40511', url: 'https://www.yto.net.cn' },
        { name: '韵达快递', hint: '韵达快递包裹', icon: ' ', color: '#F5A623', url: 'https://www.yundaex.com/cn/index.php' },
        { name: '申通快递', hint: '申通快递包裹', icon: ' ', color: '#F6A623', url: 'https://m.sto.cn/' },
        { name: '极兔速递', hint: '极兔快递包裹', icon: ' ', color: '#D40511', url: 'https://www.jtexpress.cn/' },
        { name: '丰巢', hint: '丰巢快递柜包裹', icon: ' ', color: '#2B8EFF', url: 'https://fcbox.com/index.html' },
        { name: '多多买菜', hint: '拼多多 / 多多买菜自提', icon: ' ', color: '#E02E24', url: 'https://m.pinduoduo.net/mdkd/package?entry_source=18' },
      ],
      parsed: [],
      parseError: '',
      trackingNo: '',
      tracking: false,
      pickupResult: null,
      receiverPhone: '',
      carrierIndex: 0,
      carrierOptions: ['自动识别', '申通快递', '圆通速递', '韵达快递', '中通快递', '极兔速递', '顺丰速运', '京东快递', 'EMS', '德邦'],
      carrierCodes: ['', 'shentong', 'yuantong', 'yunda', 'zhongtong', 'jitu', 'sf', 'jd', 'ems', 'debang'],
      carrierNameMap: {
        'STO': '申通快递', 'YTO': '圆通速递', 'YD': '韵达快递',
        'ZTO': '中通快递', 'JTSD': '极兔速递', 'SF': '顺丰速运',
        'JD': '京东快递', 'EMS': 'EMS', 'DBL': '德邦',
      },
      logisticsNo: '',
      logisticsLoading: false,
      trackResult: null
    };
  },
  methods: {
    goBack() {
      uni.navigateBack();
    },

    doTrackQuery() {
      if (!this.logisticsNo || this.logisticsNo.trim().length < 5) {
        uni.showToast({ title: '请输入运单号', icon: 'none' });
        return;
      }
      this.logisticsLoading = true;
      this.trackResult = null;

      const trackingNo = this.logisticsNo.trim();
      // #ifdef H5
      const url = '/uapis/api/v1/misc/tracking/query?tracking_number=' + encodeURIComponent(trackingNo);
      // #endif
      // #ifndef H5
      const url = 'https://uapis.cn/api/v1/misc/tracking/query?tracking_number=' + encodeURIComponent(trackingNo);
      // #endif

      uni.request({
        url,
        method: 'GET',
        header: {
          'Authorization': 'Bearer uapi-ocucopupSEm291RJrqfYdcpB-w2i6UbI_ycnfnwj'
        },
        timeout: 15000,
        success: (res) => {
          if (res.statusCode === 200 && res.data) {
            this.trackResult = res.data;
          } else if (res.statusCode === 404) {
            uni.showToast({ title: res.data?.message || '暂无物流信息', icon: 'none' });
          } else {
            uni.showToast({ title: '查询失败', icon: 'none' });
          }
          this.logisticsLoading = false;
        },
        fail: (err) => {
          uni.showToast({ title: '网络错误，请重试', icon: 'none' });
          this.logisticsLoading = false;
        }
      });
    },

    openCompany(item) {
      uni.vibrateShort();
      // #ifdef APP-PLUS
      plus.runtime.openURL(item.url);
      // #endif
      // #ifdef H5
      window.open(item.url);
      // #endif
    },

    onCarrierChange(e) {
      this.carrierIndex = e.detail.value;
    },

    getCarrierName(code) {
      return this.carrierNameMap[code] || code || '';
    },

    doPickupQuery() {
      if (!this.trackingNo || this.trackingNo.trim().length < 5) {
        uni.showToast({ title: '请输入运单号', icon: 'none' });
        return;
      }

      this.tracking = true;
      this.pickupResult = null;

      const data = {
        logisticCode: this.trackingNo.trim(),
        carrierCode: this.carrierCodes[this.carrierIndex],
      };
      if (this.receiverPhone) {
        data.receiverMobile = this.receiverPhone;
      }

      uniCloud.callFunction({
        name: 'kuaidi100',
        data,
        success: (res) => {
          const r = res.result;
          if (r.code === 0) {
            this.pickupResult = r.data;
            uni.vibrateShort();
          } else {
            uni.showToast({ title: r.message || '查询失败', icon: 'none' });
          }
          this.tracking = false;
        },
        fail: (err) => {
          uni.showToast({ title: '查询失败: ' + (err.message || '网络错误'), icon: 'none' });
          this.tracking = false;
        }
      });
    },

    importPickupResult() {
      if (!this.pickupResult) return;
      const data = this.pickupResult;
      let packageCodes = [];
      try {
        packageCodes = JSON.parse(uni.getStorageSync('packageCodes') || '[]');
      } catch (e) {}

      const code = data.pickUpCode;
      if (!code) {
        uni.showToast({ title: '没有取件码可导入', icon: 'none' });
        return;
      }

      const company = this.getCarrierName(data.shipperCode) || '快递代收';
      const address = data.pickUpStation || data.pickUpAddress || '';

      // 检查重复
      const dup = packageCodes.some(p => p.code === code && !p.isPicked);
      if (dup) {
        uni.showToast({ title: '该取件码已在列表中', icon: 'none' });
        return;
      }

      packageCodes.unshift({
        code,
        company,
        address,
        isPicked: false,
        showActions: false,
        isManual: false,
        tags: [],
        remark: `运单号: ${data.logisticCode}`,
        date: new Date().toLocaleString(),
        sendDate: this.formatTime(Date.now()),
      });

      uni.setStorageSync('packageCodes', JSON.stringify(packageCodes));
      uni.showToast({ title: '已导入到取件列表', icon: 'success' });
      uni.vibrateShort();
    },

    readSms() {
      this.parseError = '';
      this.parsed = [];

      // #ifdef APP-PLUS
      if (plus.os.name === 'Android') {
        this.readAndroidSms();
      } else {
        // iOS 不支持读取短信，回退到粘贴
        uni.showModal({
          title: '提示',
          content: 'iOS 不支持直接读取短信，请使用"粘贴短信"功能',
          confirmText: '去粘贴',
          success: (res) => {
            if (res.confirm) this.doPaste();
          }
        });
      }
      // #endif
      // #ifdef H5
      this.doPaste();
      // #endif
    },

    readAndroidSms() {
      const main = plus.android.runtimeMainActivity();
      const Uri = plus.android.importClass('android.net.Uri');
      const ContentResolver = plus.android.importClass('android.content.ContentResolver');

      const cr = main.getContentResolver();
      const uri = Uri.parse('content://sms/inbox');
      const cursor = cr.query(uri, ['body', 'address', 'date'], null, null, 'date desc');

      if (!cursor) {
        this.parseError = '无法读取短信，请检查权限';
        return;
      }

      const count = cursor.getCount();
      if (count === 0) {
        this.parseError = '没有收到短信';
        cursor.close();
        return;
      }

      const results = [];
      const limit = 50; // 最多扫描最近50条
      let scanned = 0;

      while (cursor.moveToNext() && scanned < limit) {
        const body = plus.android.getAttribute(cursor, 'body');
        scanned++;

        if (!body) continue;

        const parsed = this.parseSms(body);
        if (parsed.length > 0) {
          // 检查是否重复
          const isDup = results.some(r => r.code === parsed[0].code);
          if (!isDup) {
            results.push(parsed[0]);
          }
        }
      }

      cursor.close();

      if (results.length === 0) {
        this.parseError = `扫描了${scanned}条短信，未发现取件码`;
      } else {
        this.parsed = results;
        uni.vibrateShort();
      }
    },

    async doPaste() {
      this.parseError = '';
      this.parsed = [];
      try {
        const text = await this.readClipboard();
        if (!text) {
          this.parseError = '剪贴板为空';
          return;
        }
        const results = this.parseSms(text);
        if (results.length === 0) {
          this.parseError = '未识别到取件码，请检查短信内容';
          return;
        }
        this.parsed = results;
        uni.vibrateShort();
      } catch (e) {
        this.parseError = '无法读取剪贴板';
      }
    },

    readClipboard() {
      return new Promise((resolve, reject) => {
        uni.getClipboardData({
          success: (res) => resolve(res.data),
          fail: reject
        });
      });
    },

    // 用用户自定义规则匹配
    matchByCustomRules(text) {
      const rulesList = JSON.parse(uni.getStorageSync('matchRulesList') || '[]');
      const enabledRules = rulesList.filter(r => r.enabled);
      if (enabledRules.length === 0) return null;

      for (const rule of enabledRules) {
        const info = {};
        let matched = false;

        for (const key of ['code', 'express', 'address']) {
          const rc = rule.rules[key];
          if (!rc || !rc.start || !rc.end) continue;
          const si = text.indexOf(rc.start);
          if (si === -1) continue;
          const ei = text.indexOf(rc.end, si + rc.start.length);
          if (ei === -1) continue;
          const val = text.substring(si + rc.start.length, ei).trim();
          if (val) { info[key] = val; matched = true; }
        }

        if (matched && info.code) {
          console.log('自定义规则匹配:', rule.name, info);
          return {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
            platform: 'other',
            platformName: rule.name,
            color: '#999',
            code: info.code,
            location: info.address || '',
            isPicked: false,
            isManual: false,
            tags: [],
            remark: '',
            date: new Date().toLocaleString(),
            sendDate: this.formatTime(Date.now()),
          };
        }
      }
      return null;
    },

    parseSms(text) {
      // 先尝试用用户自定义规则匹配
      const customResult = this.matchByCustomRules(text);
      if (customResult) return [customResult];

      // 内置正则规则
      const rules = [
        // 菜鸟驿站
        { name: '菜鸟驿站', platform: 'cainiao', color: '#FF6A00', pattern: /取件码[为是]?\s*([A-Za-z0-9\-]{4,12})/, locPattern: /在\s*(.+?)\s*取件/ },
        { name: '菜鸟驿站', platform: 'cainiao', color: '#FF6A00', pattern: /出库码[为是]?\s*([A-Za-z0-9\-]{4,12})/, locPattern: /到\s*(.+?)[，,。\n]/ },
        // 多多买菜
        { name: '多多买菜', platform: 'duoduo', color: '#E02E24', pattern: /身份码[为是]?\s*([A-Za-z0-9]{4,8})/, locPattern: /提货点[：:]\s*(.+?)[，,。\n]/ },
        { name: '多多买菜', platform: 'duoduo', color: '#E02E24', pattern: /提货码[为是]?\s*([A-Za-z0-9]{4,8})/, locPattern: /自提点[：:]\s*(.+?)[，,。\n]/ },
        // 京东
        { name: '京东快递', platform: 'jd', color: '#E2231A', pattern: /京东.*?取件码[为是]?\s*([A-Za-z0-9]{4,8})/, locPattern: /地址[：:]\s*(.+?)[，,。\n]/ },
        { name: '京东快递', platform: 'jd', color: '#E2231A', pattern: /京东.*?凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 丰巢
        { name: '丰巢', platform: 'fengchao', color: '#2B8EFF', pattern: /丰巢.*?[：:]\s*([A-Za-z0-9]{4,8})/, locPattern: /丰巢快递柜(.+?)[，,。\n]/ },
        { name: '丰巢', platform: 'fengchao', color: '#2B8EFF', pattern: /丰巢.*?取件码[为是]?\s*([A-Za-z0-9]{4,8})/, locPattern: /柜号地址[：:]\s*(.+?)[，,。\n]/ },
        // 顺丰
        { name: '顺丰速运', platform: 'sf', color: '#333', pattern: /顺丰.*?取件码[为是]?\s*([A-Za-z0-9]{4,8})/, locPattern: /地址[：:]\s*(.+?)[，,。\n]/ },
        { name: '顺丰速运', platform: 'sf', color: '#333', pattern: /顺丰.*?凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 韵达
        { name: '韵达快递', platform: 'yunda', color: '#F5A623', pattern: /韵达.*?凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 中通
        { name: '中通快递', platform: 'zhongtong', color: '#2D8CF0', pattern: /中通.*?凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 圆通
        { name: '圆通速递', platform: 'yuantong', color: '#D40511', pattern: /圆通.*?凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 申通
        { name: '申通快递', platform: 'shentong', color: '#F6A623', pattern: /申通.*?凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 极兔
        { name: '极兔速递', platform: 'jtexpress', color: '#D40511', pattern: /极兔.*?凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 邮政
        { name: '邮政快递', platform: 'yzpy', color: '#006633', pattern: /邮政.*?凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 通用 - "凭XXX来取" 格式
        { name: '快递代收', platform: 'other', color: '#999', pattern: /凭\s*([A-Za-z0-9\-]{4,12})\s*来/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 通用 - "请凭XXX到XXX取" 格式
        { name: '快递代收', platform: 'other', color: '#999', pattern: /请凭\s*([A-Za-z0-9\-]{4,12})\s*[到来]/, locPattern: /[到已]\s*(.+?)[，,\s]/ },
        // 通用 - "取件码XXX" 格式
        { name: '快递代收', platform: 'other', color: '#999', pattern: /取件码[为是]?\s*([A-Za-z0-9\-]{4,12})/, locPattern: /在\s*(.+?)\s*取/ },
        // 通用 - "凭XXX到XXX取" 格式（无"请"字）
        { name: '快递代收', platform: 'other', color: '#999', pattern: /凭\s*([A-Za-z0-9\-]{4,12})\s*到/, locPattern: /到\s*(.+?)\s*取/ },
      ];

      const results = [];
      for (const rule of rules) {
        const match = text.match(rule.pattern);
        if (match) {
          let location = '';
          const locMatch = text.match(rule.locPattern);
          if (locMatch) location = locMatch[1].trim();

          console.log('匹配到:', rule.name, 'code:', match[1], 'location:', location);

          results.push({
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
            platform: rule.platform,
            platformName: rule.name,
            color: rule.color,
            code: match[1],
            location: location,
            isPicked: false,
            isManual: false,
            tags: [],
            remark: '',
            date: new Date().toLocaleString(),
            sendDate: this.formatTime(Date.now()),
          });
          break;
        }
      }
      return results;
    },

    formatTime(ts) {
      const d = new Date(ts);
      const pad = (n) => n.toString().padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    },

    doImport() {
      let packageCodes = [];
      try {
        packageCodes = JSON.parse(uni.getStorageSync('packageCodes') || '[]');
      } catch (e) {}

      let count = 0;
      for (const item of this.parsed) {
        const dup = packageCodes.some(p => p.code === item.code && !p.isPicked);
        if (!dup) {
          const newItem = {
            code: item.code,
            date: item.date,
            sendDate: item.sendDate,
            company: item.platformName,
            address: item.location || '',
            isPicked: false,
            showActions: false,
            isManual: false,
            tags: [],
            remark: '',
          };
          console.log('导入:', JSON.stringify(newItem));
          packageCodes.unshift(newItem);
          count++;
        }
      }

      uni.setStorageSync('packageCodes', JSON.stringify(packageCodes));
      uni.showToast({ title: `成功导入${count}个取件码`, icon: 'success' });
      uni.vibrateShort();

      this.parsed = [];
      setTimeout(() => uni.navigateBack(), 1000);
    }
  }
};
</script>

<style lang="scss">
.query-page {
  min-height: 100vh;
  background: #f5f5f5;

  .nav-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 100rpx 30rpx 20rpx;
    background: linear-gradient(135deg, #0052d9, #1673ff);

    .nav-back {
      width: 60rpx;
      height: 60rpx;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .nav-title {
      font-size: 36rpx;
      font-weight: 600;
      color: #fff;
    }

    .nav-placeholder {
      width: 60rpx;
    }
  }

  .section-title {
    padding: 30rpx 30rpx 16rpx;

    text {
      font-size: 26rpx;
      color: #999;
      font-weight: 500;
    }
  }

  .company-list {
    background: #fff;
    margin: 0 20rpx;
    border-radius: 20rpx;
    overflow: hidden;
  }

  .company-item {
    display: flex;
    align-items: center;
    padding: 24rpx 28rpx;
    border-bottom: 1px solid #f5f5f5;

    &:last-child {
      border-bottom: none;
    }

    &:active {
      background: #f8f8f8;
    }

    .company-icon {
      width: 64rpx;
      height: 64rpx;
      border-radius: 16rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28rpx;
      margin-right: 20rpx;
      flex-shrink: 0;
    }

    .company-body {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .company-name {
      font-size: 30rpx;
      color: #333;
      font-weight: 500;
    }

    .company-hint {
      font-size: 22rpx;
      color: #999;
      margin-top: 4rpx;
    }
  }

  .detect-section {
    margin: 0 20rpx;
    background: #fff;
    border-radius: 20rpx;
    overflow: hidden;
  }

  .detect-card {
    display: flex;
    align-items: center;
    gap: 20rpx;
    padding: 28rpx;
    border-bottom: 1px solid #f5f5f5;

    &:last-child {
      border-bottom: none;
    }

    &:active {
      background: #f8f8f8;
    }

    .detect-text {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .detect-title {
      font-size: 30rpx;
      color: #333;
      font-weight: 500;
    }

    .detect-desc {
      font-size: 22rpx;
      color: #999;
      margin-top: 4rpx;
    }
  }

  .track-query {
    margin: 0 20rpx;
    background: #fff;
    border-radius: 20rpx;
    padding: 24rpx;

    .track-input-row {
      display: flex;
      gap: 16rpx;
      align-items: center;
    }

    .track-input {
      flex: 1;
      height: 80rpx;
      padding: 0 24rpx;
      border: 2rpx solid #e8e8e8;
      border-radius: 12rpx;
      font-size: 30rpx;
      box-sizing: border-box;
    }

    .flex-input {
      flex: 1;
    }

    .carrier-picker {
      width: 220rpx;
      flex-shrink: 0;
    }

    .carrier-select {
      height: 80rpx;
      line-height: 80rpx;
      padding: 0 20rpx;
      border: 2rpx solid #e8e8e8;
      border-radius: 12rpx;
      font-size: 28rpx;
      color: #333;
      text-align: center;
      background: #f8f8f8;
    }

    .btn-track {
      width: 150rpx;
      height: 80rpx;
      line-height: 80rpx;
      background: #1673ff;
      color: #fff;
      font-size: 28rpx;
      font-weight: 600;
      border: none;
      border-radius: 12rpx;
      flex-shrink: 0;
    }

    .btn-track[disabled] {
      background: #ccc;
    }

    .pickup-result {
      margin-top: 20rpx;
      background: #f8f8f8;
      border-radius: 16rpx;
      padding: 30rpx;
      text-align: center;

      .pickup-code-big {
        font-size: 72rpx;
        font-weight: 700;
        color: #1673ff;
        letter-spacing: 4rpx;
        margin-bottom: 20rpx;
      }

      .pickup-info-list {
        text-align: left;
        margin-bottom: 20rpx;
      }

      .pickup-info-item {
        display: flex;
        align-items: center;
        gap: 10rpx;
        padding: 10rpx 0;

        text {
          font-size: 26rpx;
          color: #666;
        }
      }

      .btn-import-track {
        width: 100%;
        height: 72rpx;
        line-height: 72rpx;
        background: #1673ff;
        color: #fff;
        font-size: 28rpx;
        font-weight: 600;
        border: none;
        border-radius: 36rpx;
      }
    }

    .logistics-result {
      margin-top: 20rpx;
      background: #f8f8f8;
      border-radius: 16rpx;
      padding: 24rpx;

      .logistics-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8rpx;
      }

      .logistics-company {
        font-size: 30rpx;
        font-weight: 600;
        color: #333;
      }

      .logistics-status {
        font-size: 24rpx;
        font-weight: 600;
        padding: 4rpx 16rpx;
        border-radius: 16rpx;
        background: #e6f4ff;
        color: #1673ff;
      }

      .status-delivered {
        background: #f0fdf4;
        color: #16a34a;
      }

      .status-out_for_delivery {
        background: #fff7ed;
        color: #ea580c;
      }

      .logistics-no {
        font-size: 22rpx;
        color: #999;
        margin-bottom: 20rpx;
      }

      .logistics-timeline {
        padding-left: 8rpx;
      }

      .timeline-item {
        display: flex;
        min-height: 80rpx;
      }

      .timeline-dot-line {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 36rpx;
        flex-shrink: 0;
      }

      .timeline-dot {
        width: 14rpx;
        height: 14rpx;
        border-radius: 50%;
        background: #ddd;
        margin-top: 6rpx;
        flex-shrink: 0;
      }

      .timeline-dot-active {
        background: #1673ff;
        width: 18rpx;
        height: 18rpx;
      }

      .timeline-line {
        width: 2rpx;
        flex: 1;
        background: #e8e8e8;
        margin: 4rpx 0;
      }

      .timeline-content {
        flex: 1;
        padding-left: 12rpx;
        padding-bottom: 20rpx;
      }

      .timeline-text {
        font-size: 24rpx;
        color: #999;
        display: block;
      }

      .timeline-text-active {
        color: #333;
        font-weight: 600;
      }

      .timeline-time {
        font-size: 20rpx;
        color: #ccc;
        margin-top: 4rpx;
        display: block;
      }
    }
  }

  .result-section {
    margin: 20rpx;
    background: #fff;
    border-radius: 20rpx;
    padding: 20rpx;
  }

  .parsed-item {
    display: flex;
    align-items: center;
    gap: 12rpx;
    padding: 16rpx;
    background: #f8f8f8;
    border-radius: 12rpx;
    margin-bottom: 12rpx;
  }

  .parsed-platform {
    color: #fff;
    font-size: 20rpx;
    font-weight: 600;
    padding: 4rpx 16rpx;
    border-radius: 16rpx;
    flex-shrink: 0;
  }

  .parsed-body {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .parsed-code {
    font-size: 36rpx;
    font-weight: 700;
    color: #333;
    letter-spacing: 2rpx;
  }

  .parsed-loc-row {
    display: flex;
    align-items: center;
    gap: 6rpx;
    margin-top: 8rpx;
  }

  .parsed-loc {
    font-size: 26rpx;
    color: #666;
  }

  .btn-import {
    width: 100%;
    height: 80rpx;
    line-height: 80rpx;
    background: #1673ff;
    color: #fff;
    font-size: 30rpx;
    font-weight: 600;
    border: none;
    border-radius: 40rpx;
    margin-top: 8rpx;
  }

  .parse-error {
    margin: 20rpx;
    padding: 24rpx;
    background: #fff2f0;
    border-radius: 16rpx;
    color: #ff4d4f;
    font-size: 26rpx;
    text-align: center;
  }
}
</style>
