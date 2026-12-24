import { Card, CardContent, Tabs, TabsContent, TabsList, TabsTrigger } from '@chirag127/oriz-shell'
import { useEffect, useState } from 'react'
import { TOOLS, type ToolId } from '../lib/tools'
import BaseConverter from './BaseConverter'
import ColorConverter from './ColorConverter'
import DataConverter from './DataConverter'
import UnitConverter from './UnitConverter'

const isTool = (s: string): s is ToolId => TOOLS.some((t) => t.id === s)

export default function ConverterApp() {
  const [tool, setTool] = useState<ToolId>('data')

  useEffect(() => {
    const sync = () => {
      const h = location.hash.slice(1)
      if (isTool(h)) setTool(h)
    }
    sync()
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])

  const pick = (id: string) => {
    if (!isTool(id)) return
    setTool(id)
    history.replaceState(null, '', `#${id}`)
  }

  return (
    <section className="mt-6">
      <Tabs value={tool} onValueChange={pick}>
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 lg:grid-cols-4" aria-label="Converter type">
          {TOOLS.map((t) => (
            <TabsTrigger key={t.id} value={t.id} className="flex-col items-start gap-0 whitespace-normal px-3 py-2 text-left">
              <span className="font-semibold">{t.label}</span>
              <span className="text-xs font-normal text-muted-foreground">{t.brief}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <Card className="mt-4 min-w-0">
          <CardContent>
            <TabsContent value="data">
              <DataConverter />
            </TabsContent>
            <TabsContent value="units">
              <UnitConverter />
            </TabsContent>
            <TabsContent value="bases">
              <BaseConverter />
            </TabsContent>
            <TabsContent value="color">
              <ColorConverter />
            </TabsContent>
          </CardContent>
        </Card>
      </Tabs>
    </section>
  )
}
