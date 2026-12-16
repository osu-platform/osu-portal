import { useSubgroupFilter } from "../../exams/hooks/useSubgroupFilter"
import { useEffect, useState } from "react"
import { useScheduleView } from "../../../model/useScheduleView"
import { LessonEntity } from "../model/schemas"

const useLessons = () => {
  const { data, confirmed } = useScheduleView()
  const { isVisible } = useSubgroupFilter(
    confirmed.type === "group" ? (confirmed.id ?? "") : ""
  )
  const [lessons, setLessons] = useState<Record<string, LessonEntity[]>>({})

  useEffect(() => {
    const newLessons: { [key: string]: LessonEntity[] } = {}

    data.filter(isVisible).map((item) => {
      if (newLessons[item.realDay]) {
        newLessons[item.realDay] = [...newLessons[item.realDay], item]
      } else {
        newLessons[item.realDay] = [item]
      }
    })

    setLessons(newLessons)
  }, [data, confirmed.id, isVisible])

  return lessons
}

export default useLessons
