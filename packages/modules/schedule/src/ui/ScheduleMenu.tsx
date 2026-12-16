import { useScheduleView } from "../features/schedule-view/model/useScheduleView"
import {
  useSubgroupFilter,
  extractSubjectsWithSubgroups,
} from "../features/schedule-view/features/exams/hooks/useSubgroupFilter"
import { SubgroupFilterModal } from "../features/schedule-view/features/exams/ui/SubgroupFilterModal"
import { useSchedulePreferences } from "../features/schedule-view/hooks/useSchedulePreferences"
import { Badge, ButtonCell, Popper } from "@portal/shared-ui"
import { useRef, useState } from "react"
import { useClickOutside } from "@portal/shared-ui/hooks"
import {
  Calendar,
  HandWrite,
  Heart,
  HeartFill,
  LightBulb,
  QR,
  Quit,
  Ring,
  Users,
} from "@portal/shared-assets"
import { AboutModal } from "./AboutModal"
import {
  useOnboardingStep,
  onboardingHintRef,
} from "../features/schedule-onboarding/lib"
import type {
  FavoriteItem,
  ScheduleMode,
} from "../features/schedule-view/features/day-lessons/types/ui"
import styles from "./ScheduleMenu.module.css"
import { SubscriptionModal } from "../features/schedule-subscribe/ui/SubscriptionModal"
import { ScheduleTarget } from "../features/schedule-view/hooks/useSelectOptions/store"
import AddToCalendarModal from "../features/schedule-view/features/day-lessons/ui/export/AddToCalendarModal"

type ScheduleMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: ScheduleMode
  onModeChange: (mode: ScheduleMode) => void
  favorites: FavoriteItem[]
  isFavorite: boolean
  onToggleFavorite?: () => void
  onShare?: () => void
  onOpenSite?: () => void
  menuRef: React.RefObject<HTMLElement>
  scheduleStatus: ScheduleTarget
  scheduleTitle?: string
}

const CurrentModeBadge = () => <Badge type="dot" />

export const ScheduleMenu = ({
  open,
  onOpenChange,
  mode,
  onModeChange,
  isFavorite,
  onToggleFavorite,
  onShare,
  onOpenSite,
  menuRef,
  scheduleStatus,
  scheduleTitle,
}: ScheduleMenuProps) => {
  const { defaultSchedule, setDefault, clearDefault } = useSchedulePreferences()
  const pinned =
    defaultSchedule &&
    defaultSchedule.type === scheduleStatus?.type &&
    defaultSchedule.id === scheduleStatus?.id
  const { data } = useScheduleView()
  const groupId = scheduleStatus?.type === "group" ? scheduleStatus.id : ""
  const { hidden, toggle } = useSubgroupFilter(groupId)
  const [filters, setFilters] = useState(false)
  const targetRef = menuRef
  const { ref: watchRef, pass: passWatch } = useOnboardingStep("watchSchedule")
  const [openExportModal, setOpenExportModal] = useState<boolean>(false)
  const [openSubscriptionModal, setOpenSubscriptionModal] =
    useState<boolean>(false)
  const [openAboutModal, setOpenAboutModal] = useState<boolean>(false)
  const popperRef = useRef<HTMLDivElement>(null)

  // Close menu when clicking outside
  useClickOutside(
    () => {
      if (open) onOpenChange(false)
    },
    popperRef,
    menuRef,
    onboardingHintRef
  )

  return (
    <div className={styles.wrapper}>
      {open && (
        <Popper
          ref={popperRef}
          targetRef={targetRef}
          placement="bottom-end"
          className={styles.menu}
          offsetByMainAxis={8}
          onClick={() => onOpenChange(false)}
        >
          <ButtonCell
            before={<Calendar />}
            after={mode === "day" ? <CurrentModeBadge /> : undefined}
            onClick={() => onModeChange("day")}
          >
            Расписание
          </ButtonCell>
          {scheduleStatus?.type === "group" && (
            <ButtonCell
              before={<HandWrite />}
              onClick={() => onModeChange("session")}
              after={mode === "session" ? <CurrentModeBadge /> : undefined}
            >
              Сессия
            </ButtonCell>
          )}

          <div className={styles.divider} />

          {scheduleStatus?.type !== "audience" && (
            <ButtonCell
              before={<Ring />}
              ref={watchRef as unknown as React.Ref<HTMLElement>}
              onClick={() => {
                void passWatch()
                onOpenChange(false)
                setOpenSubscriptionModal(true)
              }}
              disabled={!scheduleStatus?.type}
            >
              Подписки
            </ButtonCell>
          )}
          {groupId &&
            mode === "day" &&
            data.some((item) => Number(item.group.subgroupCount) > 1) && (
              <ButtonCell
                before={<Users />}
                onClick={() => {
                  onOpenChange(false)
                  setFilters(true)
                }}
              >
                Мои подгруппы
              </ButtonCell>
            )}
          {scheduleStatus && (
            <ButtonCell
              before={<Calendar />}
              onClick={() => {
                if (pinned) void clearDefault()
                else
                  void setDefault({
                    ...scheduleStatus,
                    name: scheduleTitle || scheduleStatus.id,
                    view: "day",
                    query: null,
                  })
              }}
            >
              {pinned ? "Убрать из основных" : "Сделать основным"}
            </ButtonCell>
          )}
          {import.meta.env.VITE_MAX_SCHEDULE !== "1" && (
            <>
              <ButtonCell before={<QR />} onClick={onShare} disabled>
                Поделиться
              </ButtonCell>
              <ButtonCell
                before={<Calendar />}
                onClick={() => setOpenExportModal(true)}
                disabled={!scheduleStatus?.type || !scheduleStatus.id}
              >
                Добавить в календарь
              </ButtonCell>
            </>
          )}
          <ButtonCell
            before={isFavorite ? <HeartFill /> : <Heart />}
            onClick={onToggleFavorite}
            disabled={!scheduleStatus?.type || !scheduleStatus.id}
          >
            {isFavorite ? "Убрать из избранного" : "Добавить в избранное"}
          </ButtonCell>
          {import.meta.env.VITE_MAX_SCHEDULE !== "1" && (
            <>
              <ButtonCell before={<Quit />} onClick={onOpenSite}>
                На сайте ОГУ
              </ButtonCell>

              <div className={styles.divider} />

              <ButtonCell
                before={<LightBulb />}
                onClick={() => {
                  onOpenChange(false)
                  setOpenAboutModal(true)
                }}
              >
                О приложении
              </ButtonCell>
            </>
          )}
        </Popper>
      )}
      {filters && (
        <SubgroupFilterModal
          open={filters}
          onOpenChange={setFilters}
          subjects={extractSubjectsWithSubgroups(data)}
          hidden={hidden}
          onToggle={toggle}
        />
      )}
      <AddToCalendarModal
        open={openExportModal}
        onOpenChange={setOpenExportModal}
        confirmed={scheduleStatus}
      />
      <SubscriptionModal
        open={openSubscriptionModal}
        onOpenChange={setOpenSubscriptionModal}
        confirmed={scheduleStatus}
        scheduleTitle={scheduleTitle}
      />
      <AboutModal open={openAboutModal} onOpenChange={setOpenAboutModal} />
    </div>
  )
}
