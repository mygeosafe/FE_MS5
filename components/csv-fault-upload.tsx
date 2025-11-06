"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Upload, X, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import type { FaultTagUpload } from "@/lib/db/types"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface CSVFaultUploadProps {
  onUploadComplete?: (faultTags: FaultTagUpload[]) => void
  onCancel?: () => void
}

export function CSVFaultUpload({ onUploadComplete, onCancel }: CSVFaultUploadProps) {
  const [faultTags, setFaultTags] = useState<FaultTagUpload[]>([])
  const [file, setFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    if (!selectedFile.name.endsWith('.csv')) {
      toast.error('Please select a CSV file')
      return
    }

    setFile(selectedFile)
    parseCSV(selectedFile)
  }

  const parseCSV = async (file: File) => {
    try {
      const text = await file.text()
      const lines = text.split('\n').map(line => line.trim()).filter(line => line)

      // Skip header if present
      const startIndex = lines[0].toLowerCase().includes('tag') ? 1 : 0
      
      const parsedTags: FaultTagUpload[] = []

      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i]
        const parts = line.split(',').map(p => p.trim())

        if (parts.length >= 2) {
          parsedTags.push({
            tag_name: parts[0],
            description: parts[1],
            category: (parts[2] as any) || 'internal'
          })
        }
      }

      setFaultTags(parsedTags)
      toast.success(`Parsed ${parsedTags.length} fault tags`)
    } catch (error) {
      console.error('Failed to parse CSV:', error)
      toast.error('Failed to parse CSV file')
    }
  }

  const updateCategory = (index: number, category: FaultTagUpload['category']) => {
    const updated = [...faultTags]
    updated[index].category = category
    setFaultTags(updated)
  }

  const removeFaultTag = (index: number) => {
    setFaultTags(faultTags.filter((_, i) => i !== index))
  }

  const handleUpload = () => {
    if (faultTags.length === 0) {
      toast.error('No fault tags to upload')
      return
    }

    onUploadComplete?.(faultTags)
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="csv-upload">Upload CSV File</Label>
        <div className="mt-2">
          <input
            ref={fileInputRef}
            id="csv-upload"
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button
            variant="outline"
            className="w-full"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4 mr-2" />
            {file ? file.name : 'Choose CSV File'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          CSV format: Tag Name, Description, Category (optional)
        </p>
      </div>

      {faultTags.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">Preview ({faultTags.length} tags)</h3>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setFaultTags([])
                setFile(null)
                if (fileInputRef.current) fileInputRef.current.value = ''
              }}
            >
              Clear
            </Button>
          </div>

          <div className="max-h-80 overflow-y-auto border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tag Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {faultTags.map((tag, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-mono text-xs">{tag.tag_name}</TableCell>
                    <TableCell className="text-xs">{tag.description}</TableCell>
                    <TableCell>
                      <Select
                        value={tag.category}
                        onValueChange={(value) => updateCategory(index, value as FaultTagUpload['category'])}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="internal">Internal</SelectItem>
                          <SelectItem value="utilities">Utilities</SelectItem>
                          <SelectItem value="operations">Operations</SelectItem>
                          <SelectItem value="upstream">Upstream</SelectItem>
                          <SelectItem value="downstream">Downstream</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => removeFaultTag(index)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex gap-2 mt-4">
            <Button onClick={handleUpload} className="flex-1">
              <Check className="h-4 w-4 mr-2" />
              Import {faultTags.length} Tags
            </Button>
            {onCancel && (
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}

