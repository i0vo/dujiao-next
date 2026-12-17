<template>
  <div class="profile-panel">
    <header class="profile-heading">
      <span class="profile-icon"><UserCircle aria-hidden="true" /></span>
      <div>
        <h2>{{ t('personalCenter.profile.title') }}</h2>
        <p>{{ t('personalCenter.profile.subtitle') }}</p>
      </div>
    </header>

    <Alert v-if="profileAlert" class="mb-5" :variant="pageAlertVariant(profileAlert.level)" :class="pageAlertToneClass(profileAlert.level)">
      <AlertDescription>{{ profileAlert.message }}</AlertDescription>
    </Alert>

    <form class="profile-form" @submit.prevent="handleSaveProfile">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="md:col-span-2">
          <Label for="profile-email" class="mb-2 block">{{ t('personalCenter.profile.emailLabel') }}</Label>
          <Input id="profile-email" :model-value="userProfileStore.profile?.email || ''" disabled class="h-11" />
        </div>

        <div>
          <Label for="profile-nickname" class="mb-2 block">{{ t('personalCenter.profile.nicknameLabel') }}</Label>
          <Input
            id="profile-nickname"
            v-model="profileForm.nickname"
            :placeholder="t('personalCenter.profile.nicknamePlaceholder')"
            maxlength="32"
            class="h-11"
          />
        </div>

        <div>
          <Label for="profile-locale" class="mb-2 block">{{ t('personalCenter.profile.localeLabel') }}</Label>
          <Select v-model="profileForm.locale">
            <SelectTrigger id="profile-locale" class="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="zh-CN">简体中文</SelectItem>
              <SelectItem value="zh-TW">繁體中文</SelectItem>
              <SelectItem value="en-US">English</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="profile-footer">
        <Button type="submit" :disabled="userProfileStore.savingProfile" class="h-11 font-bold">
          {{ userProfileStore.savingProfile ? t('personalCenter.profile.saving') : t('personalCenter.profile.save') }}
        </Button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { UserCircle } from 'lucide-vue-next'
import { pageAlertVariant, pageAlertToneClass, type PageAlert } from '../../../utils/alerts'
import { useUserProfileStore } from '../../../stores/userProfile'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const { t } = useI18n()
const userProfileStore = useUserProfileStore()

const profileForm = reactive({
  nickname: '',
  locale: 'zh-CN',
})

const profileAlert = ref<PageAlert | null>(null)

const handleSaveProfile = async () => {
  profileAlert.value = null
  const payload = {
    nickname: profileForm.nickname.trim(),
    locale: profileForm.locale,
  }
  const ok = await userProfileStore.saveProfile(payload)
  if (!ok) {
    profileAlert.value = {
      level: 'error',
      message: userProfileStore.profileError || t('personalCenter.common.saveFailed'),
    }
    return
  }
  profileAlert.value = {
    level: 'success',
    message: t('personalCenter.profile.saveSuccess'),
  }
}

watch(
  () => userProfileStore.profile,
  (profile) => {
    if (!profile) return
    profileForm.nickname = profile.nickname || ''
    profileForm.locale = profile.locale || 'zh-CN'
  },
  { immediate: true }
)
</script>

<style scoped>
.profile-panel { padding: 20px; border: 1px solid var(--ui-border); border-radius: 12px; background: var(--ui-bg-elevated); min-width: 0; }
.profile-heading { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }
.profile-icon { display: grid; place-items: center; width: 32px; height: 32px; flex-shrink: 0; border-radius: 8px; background: var(--ui-bg-muted); color: var(--ui-text-secondary); }
.profile-icon svg { width: 18px; height: 18px; }
.profile-heading h2 { font-size: 16px; line-height: 24px; font-weight: 600; }
.profile-heading p { margin-top: 4px; font-size: 12px; color: var(--ui-text-muted); }
.profile-form :deep(label) { font-size: 12px; color: var(--ui-text-secondary); }
.profile-form :deep(input), .profile-form :deep([role="combobox"]) { height: 32px; border-radius: 6px; font-size: 12px; box-shadow: none; }
.profile-footer { display: flex; justify-content: flex-end; margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--ui-border); }
.profile-footer :deep(button) { height: 32px; padding: 6px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }
@media (max-width: 767px) { .profile-panel { padding: 16px; } }
@media (pointer: coarse) { .profile-form :deep(input), .profile-form :deep([role="combobox"]), .profile-footer :deep(button) { min-height: 44px; } }
</style>
