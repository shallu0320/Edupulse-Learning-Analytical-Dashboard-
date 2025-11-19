import { useState, useEffect } from 'react'
import { apiCall } from '../utils/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import { Plus, Edit } from 'lucide-react'
import { toast } from 'sonner@2.0.3'

interface MarksManagerProps {
  user: any
  token: string
}

export function MarksManager({ user, token }: MarksManagerProps) {
  const [marks, setMarks] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [assignments, setAssignments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isGradeOpen, setIsGradeOpen] = useState(false)
  const [formData, setFormData] = useState({
    studentId: '',
    assignmentId: '',
    marks: '',
    feedback: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [marksData, studentsData, assignmentsData] = await Promise.all([
        apiCall('/marks', {}, token),
        apiCall('/students', {}, token),
        apiCall('/assignments', {}, token)
      ])
      setMarks(marksData.marks)
      setStudents(studentsData.students)
      setAssignments(assignmentsData.assignments)
    } catch (error) {
      console.error('Failed to load data:', error)
      toast.error('Failed to load marks')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      await apiCall('/marks', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          marks: parseFloat(formData.marks)
        })
      }, token)
      
      toast.success('Marks submitted successfully!')
      setIsGradeOpen(false)
      setFormData({ studentId: '', assignmentId: '', marks: '', feedback: '' })
      loadData()
    } catch (error) {
      console.error('Failed to submit marks:', error)
      toast.error('Failed to submit marks')
    }
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student?.name || 'Unknown Student'
  }

  const getAssignmentTitle = (assignmentId: string) => {
    const assignment = assignments.find(a => a.id === assignmentId)
    return assignment?.title || 'Unknown Assignment'
  }

  const getMaxMarks = (assignmentId: string) => {
    const assignment = assignments.find(a => a.id === assignmentId)
    return assignment?.maxMarks || 100
  }

  if (loading) {
    return <div>Loading marks...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl">Marks Management</h2>
          <p className="text-sm text-gray-600">Grade student assignments</p>
        </div>
        <Dialog open={isGradeOpen} onOpenChange={setIsGradeOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Submit Marks
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Submit Marks</DialogTitle>
              <DialogDescription>Grade a student's assignment</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="student">Student</Label>
                <Select
                  value={formData.studentId}
                  onValueChange={(value) => setFormData({ ...formData, studentId: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a student" />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((student) => (
                      <SelectItem key={student.id} value={student.id}>
                        {student.name} ({student.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="assignment">Assignment</Label>
                <Select
                  value={formData.assignmentId}
                  onValueChange={(value) => setFormData({ ...formData, assignmentId: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an assignment" />
                  </SelectTrigger>
                  <SelectContent>
                    {assignments.map((assignment) => (
                      <SelectItem key={assignment.id} value={assignment.id}>
                        {assignment.title} (Max: {assignment.maxMarks})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="marks">Marks Obtained</Label>
                <Input
                  id="marks"
                  type="number"
                  step="0.5"
                  value={formData.marks}
                  onChange={(e) => setFormData({ ...formData, marks: e.target.value })}
                  placeholder="85"
                  max={formData.assignmentId ? getMaxMarks(formData.assignmentId) : undefined}
                  required
                />
                {formData.assignmentId && (
                  <p className="text-sm text-gray-600">
                    Max Marks: {getMaxMarks(formData.assignmentId)}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="feedback">Feedback (Optional)</Label>
                <Textarea
                  id="feedback"
                  value={formData.feedback}
                  onChange={(e) => setFormData({ ...formData, feedback: e.target.value })}
                  placeholder="Great work! Keep it up."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsGradeOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Submit Marks</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Submitted Marks</CardTitle>
          <CardDescription>All graded assignments</CardDescription>
        </CardHeader>
        <CardContent>
          {marks.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Assignment</TableHead>
                    <TableHead>Marks</TableHead>
                    <TableHead>Feedback</TableHead>
                    <TableHead>Graded On</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {marks.map((mark) => (
                    <TableRow key={`${mark.studentId}-${mark.assignmentId}`}>
                      <TableCell>{getStudentName(mark.studentId)}</TableCell>
                      <TableCell>{getAssignmentTitle(mark.assignmentId)}</TableCell>
                      <TableCell>
                        <span className="font-medium">{mark.marks}</span>
                        <span className="text-gray-600">/{getMaxMarks(mark.assignmentId)}</span>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {mark.feedback || '-'}
                      </TableCell>
                      <TableCell>
                        {new Date(mark.gradedAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">No marks submitted yet</p>
              <Button onClick={() => setIsGradeOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Submit First Marks
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
