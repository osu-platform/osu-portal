import { getModuleApiClient, getSdk } from "@portal/module-sdk"
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query"
import { useCallback, useState } from "react"
import type { LessonEntity } from "../model/schemas"

const STORAGE_PREFIX = "exam_subgroup_filter__"

export interface SubgroupInfo {
  num: string
  abbr: string
}

export interface SubjectWithSubgroups {
  subjectCode: string
  subjectName: string
  subgroups: SubgroupInfo[]
}

/** Ключ скрытия: subjectCode__subgroupNum */
export function makeFilterKey(subjectCode: string, subgroupNum: string) {
  return `${subjectCode}__${subgroupNum}`
}

function loadHidden(groupId: string): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + groupId)
    const arr: string[] = raw ? JSON.parse(raw) : []
    return new Set(arr)
  } catch {
    return new Set()
  }
}

function saveHidden(groupId: string, hidden: Set<string>) {
  localStorage.setItem(STORAGE_PREFIX + groupId, JSON.stringify([...hidden]))
}

/** Возвращает предметы у которых есть больше одной подгруппы */
export function extractSubjectsWithSubgroups(
  items: LessonEntity[]
): SubjectWithSubgroups[] {
  // subjectCode -> subgroupNum -> abbr
  const map = new Map<string, { name: string; subs: Map<string, string> }>()

  for (const item of items) {
    const num = item.group.subgroupNum
    if (
      !num ||
      num === "0" ||
      Number(item.group.subgroupCount) <= 1 ||
      !item.subject.code
    )
      continue

    if (!map.has(item.subject.code)) {
      map.set(item.subject.code, { name: item.subject.name, subs: new Map() })
    }
    const entry = map.get(item.subject.code)!
    if (!entry.subs.has(num)) {
      entry.subs.set(num, item.group.subgroupAbbr || `Подгр. ${num}`)
    }
  }

  const result: SubjectWithSubgroups[] = []
  for (const [subjectCode, { name, subs }] of map.entries()) {
    result.push({
      subjectCode,
      subjectName: name,
      subgroups: [...subs.entries()]
        .map(([num, abbr]) => ({ num, abbr }))
        .sort((a, b) => a.num.localeCompare(b.num)),
    })
  }

  return result
}

export function useSubgroupFilter(groupId: string) {
  const remote = import.meta.env.VITE_MAX_SCHEDULE === "1" && Boolean(groupId)
  const client = useQueryClient()
  const key = ["schedule-subgroups", groupId]
  const url = "/api/v1/preferences/subgroups/" + groupId
  const http = () => getModuleApiClient(getSdk().config.scheduleApiUrl)
  const [local, setLocal] = useState<Set<string>>(() =>
    remote ? new Set<string>() : loadHidden(groupId)
  )
  const query = useQuery({
    queryKey: key,
    enabled: remote,
    staleTime: 30000,
    queryFn: async () =>
      new Set<string>(
        (await http().get<{ hidden: string[] }>(url)).data.hidden
      ),
  })
  const hidden = remote ? (query.data ?? local) : local
  const save = useMutation({
    mutationFn: async (next: Set<string>) =>
      http().put(url, { hidden: [...next] }),
    onSuccess: (_, next) => client.setQueryData(key, next),
    onError: () => window.alert("Не удалось сохранить выбор подгрупп."),
  })
  const toggle = (subjectCode: string, subgroupNum: string) => {
    if (remote && (!query.data || save.isPending)) return
    const id = makeFilterKey(subjectCode, subgroupNum)
    const next = new Set(hidden)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    if (remote) save.mutate(next)
    else {
      setLocal(next)
      saveHidden(groupId, next)
    }
  }

  const isVisible = useCallback(
    (item: LessonEntity): boolean => {
      const num = item.group.subgroupNum
      if (!num || num === "0" || Number(item.group.subgroupCount) <= 1)
        return true
      return !hidden.has(makeFilterKey(item.subject.code, num))
    },
    [hidden]
  )

  return { hidden, toggle, isVisible }
}
