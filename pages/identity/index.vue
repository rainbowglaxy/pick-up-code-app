<template>
  <view class="identity-page">
    <!-- 标题栏 -->
    <view class="nav-bar">
      <view class="nav-back" @click="goBack">
        <uni-icons type="left" size="20" color="#fff"></uni-icons>
      </view>
      <text class="nav-title">我的身份码</text>
      <view class="nav-placeholder"></view>
    </view>

    <!-- 平台卡片 -->
    <view class="card-list">
      <!-- 淘宝/菜鸟 -->
      <view class="identity-card cainiao" @click="openCainiao">
        <view class="card-left">
          <image class="platform-icon" src="/static/images/taobao.png" mode="aspectFit"></image>
        </view>
        <view class="card-body">
          <text class="platform-name">淘宝 / 菜鸟驿站</text>
          <text class="platform-desc">取件时出示身份码，驿站扫码确认</text>
        </view>
        <view class="card-arrow">
          <uni-icons type="right" size="18" color="#ccc"></uni-icons>
        </view>
      </view>

      <!-- 多多买菜 -->
      <view class="identity-card duoduo" @click="openDuoduo">
        <view class="card-left">
          <image class="platform-icon" src="/static/images/pinduoduo.png" mode="aspectFit"></image>
        </view>
        <view class="card-body">
          <text class="platform-name">多多买菜</text>
          <text class="platform-desc">取货时出示身份码，自提点扫码确认</text>
        </view>
        <view class="card-arrow">
          <uni-icons type="right" size="18" color="#ccc"></uni-icons>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  methods: {
    goBack() {
      uni.navigateBack();
    },

    // 淘宝身份码：调起淘宝 App
    openCainiao() {
      uni.vibrateShort();
      // #ifdef APP-PLUS
      const url = 'taobao://market.m.taobao.com/app/cn-yz/multi-activity/authCode.html?bizEntry=ALIPAY_GUOGUO';
      if (plus.runtime.isApplicationExist({ pname: 'com.taobao.taobao', action: 'taobao://' })) {
        plus.runtime.openURL(url);
      } else {
        uni.showModal({
          title: '提示',
          content: '请先安装淘宝App',
          confirmText: '去下载',
          success(res) {
            if (res.confirm) {
              plus.runtime.openURL('https://apps.apple.com/app/taobao/id387682726');
            }
          }
        });
      }
      // #endif
      // #ifdef H5
      window.open('https://market.m.taobao.com/app/cn-yz/multi-activity/authCode.html?bizEntry=ALIPAY_GUOGUO');
      // #endif
    },

    // 多多买菜：用浏览器打开身份码页面
    openDuoduo() {
      uni.vibrateShort();
      // #ifdef APP-PLUS
      plus.runtime.openURL('https://m.pinduoduo.net/mdkd/package?entry_source=18');
      // #endif
      // #ifdef H5
      window.open('https://m.pinduoduo.net/mdkd/package?entry_source=18');
      // #endif
    }
  }
};
</script>

<style lang="scss">
.identity-page {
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

  .card-list {
    padding: 30rpx;
  }

  .identity-card {
    display: flex;
    align-items: center;
    background: #fff;
    border-radius: 24rpx;
    padding: 36rpx 30rpx;
    margin-bottom: 24rpx;
    box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);

    &.cainiao {
      border-left: 6rpx solid #FF6A00;
    }

    &.duoduo {
      border-left: 6rpx solid #E02E24;
    }

    &:active {
      opacity: 0.85;
    }

    .card-left {
      flex-shrink: 0;
      margin-right: 24rpx;
    }

    .platform-icon {
      width: 88rpx;
      height: 88rpx;
      border-radius: 20rpx;
    }

    .card-body {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    .platform-name {
      font-size: 34rpx;
      font-weight: 600;
      color: #333;
      margin-bottom: 8rpx;
    }

    .platform-desc {
      font-size: 24rpx;
      color: #999;
    }

    .card-arrow {
      flex-shrink: 0;
      margin-left: 16rpx;
    }
  }
}
</style>
