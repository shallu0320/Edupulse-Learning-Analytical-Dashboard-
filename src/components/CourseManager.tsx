import { useState, useEffect } from 'react'
import { apiCall } from '../utils/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Plus, Edit, Trash2, Sparkles } from 'lucide-react'
import { toast } from 'sonner@2.0.3'

interface CourseManagerProps {
  user: any
  token: string
}

export function CourseManager({ user, token }: CourseManagerProps) {
  const [courses, setCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState<any>(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    materials: ''
  })
  const [summarizing, setSummarizing] = useState(false)

  useEffect(() => {
    loadCourses()
  }, [])

  const loadCourses = async () => {
    try {
      const data = await apiCall('/courses', {}, token)
      setCourses(data.courses)
    } catch (error) {
      console.error('Failed to load courses:', error)
      toast.error('Failed to load courses')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      if (editingCourse) {
        await apiCall(`/courses/${editingCourse.id}`, {
          method: 'PUT',
          body: JSON.stringify(formData)
        }, token)
        toast.success('Course updated successfully!')
      } else {
        await apiCall('/courses', {
          method: 'POST',
          body: JSON.stringify(formData)
        }, token)
        toast.success('Course created successfully!')
      }
      
      setIsCreateOpen(false)
      setEditingCourse(null)
      setFormData({ title: '', description: '', materials: '' })
      loadCourses()
    } catch (error) {
      console.error('Failed to save course:', error)
      toast.error('Failed to save course')
    }
  }

  const handleDelete = async (courseId: string) => {
    if (!confirm('Are you sure you want to delete this course?')) return
    
    try {
      await apiCall(`/courses/${courseId}`, { method: 'DELETE' }, token)
      toast.success('Course deleted successfully!')
      loadCourses()
    } catch (error) {
      console.error('Failed to delete course:', error)
      toast.error('Failed to delete course')
    }
  }

  const handleSummarize = async () => {
    if (!formData.materials) {
      toast.error('Please add some materials to summarize')
      return
    }

    setSummarizing(true)
    try {
      const result = await apiCall('/ai/summarize', {
        method: 'POST',
        body: JSON.stringify({ text: formData.materials })
      }, token)
      
      setFormData(prev => ({
        ...prev,
        description: result.summary
      }))
      toast.success('AI summary generated!')
    } catch (error) {
      console.error('Failed to generate summary:', error)
      toast.error('Failed to generate summary. Make sure OpenAI API key is configured.')
    } finally {
      setSummarizing(false)
    }
  }

  const openEditDialog = (course: any) => {
    setEditingCourse(course)
    setFormData({
      title: course.title,
      description: course.description,
      materials: course.materials || ''
    })
    setIsCreateOpen(true)
  }

  const resetForm = () => {
    setFormData({ title: '', description: '', materials: '' })
    setEditingCourse(null)
  }

  if (loading) {
    return <div>Loading courses...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl">Course Management</h2>
          <p className="text-sm text-gray-600">Create and manage your courses</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={(open) => {
          setIsCreateOpen(open)
          if (!open) resetForm()
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Course
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingCourse ? 'Edit Course' : 'Create New Course'}
              </DialogTitle>
              <DialogDescription>
                {editingCourse ? 'Update course details' : 'Add a new course to your curriculum'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Course Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Introduction to Machine Learning"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="materials">Course Materials (Optional)</Label>
                <Textarea
                  id="materials"
                  value={formData.materials}
                  onChange={(e) => setFormData({ ...formData, materials: e.target.value })}
                  placeholder="Paste your course notes or materials here..."
                  rows={6}
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={handleSummarize}
                  disabled={summarizing || !formData.materials}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  {summarizing ? 'Generating AI Summary...' : 'Generate AI Summary'}
                </Button>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Course Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what students will learn..."
                  rows={4}
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => {
                  setIsCreateOpen(false)
                  resetForm()
                }}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingCourse ? 'Update Course' : 'Create Course'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.length > 0 ? (
          courses.map((course) => (
            <Card key={course.id}>
              <CardHeader>
                <CardTitle>{course.title}</CardTitle>
                <CardDescription>
                  Created {new Date(course.createdAt).toLocaleDateString()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700 mb-4">{course.description}</p>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => openEditDialog(course)}
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => handleDelete(course.id)}
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full text-center py-12">
            <p className="text-gray-500 mb-4">No courses yet</p>
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Course
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
