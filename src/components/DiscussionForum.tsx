import { useState, useEffect } from 'react'
import { apiCall } from '../utils/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Avatar, AvatarFallback } from './ui/avatar'
import { MessageSquare, Plus, Send, User } from 'lucide-react'
import { toast } from 'sonner@2.0.3'

interface DiscussionForumProps {
  user: any
  token: string
}

export function DiscussionForum({ user, token }: DiscussionForumProps) {
  const [discussions, setDiscussions] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [selectedDiscussion, setSelectedDiscussion] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [formData, setFormData] = useState({
    courseId: '',
    title: '',
    content: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [discussionsData, coursesData] = await Promise.all([
        apiCall('/discussions', {}, token),
        apiCall('/courses', {}, token)
      ])
      setDiscussions(discussionsData.discussions)
      setCourses(coursesData.courses)
    } catch (error) {
      console.error('Failed to load discussions:', error)
      toast.error('Failed to load discussions')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateDiscussion = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      await apiCall('/discussions', {
        method: 'POST',
        body: JSON.stringify(formData)
      }, token)
      
      toast.success('Discussion created successfully!')
      setIsCreateOpen(false)
      setFormData({ courseId: '', title: '', content: '' })
      loadData()
    } catch (error) {
      console.error('Failed to create discussion:', error)
      toast.error('Failed to create discussion')
    }
  }

  const handleReply = async (discussionId: string) => {
    if (!replyText.trim()) return

    try {
      await apiCall(`/discussions/${discussionId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content: replyText })
      }, token)
      
      toast.success('Reply posted!')
      setReplyText('')
      loadData()
      
      // Refresh selected discussion
      const updated = await apiCall('/discussions', {}, token)
      const updatedDiscussion = updated.discussions.find((d: any) => d.id === discussionId)
      if (updatedDiscussion) {
        setSelectedDiscussion(updatedDiscussion)
      }
    } catch (error) {
      console.error('Failed to post reply:', error)
      toast.error('Failed to post reply')
    }
  }

  const getCourseName = (courseId: string) => {
    const course = courses.find(c => c.id === courseId)
    return course?.title || 'General'
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  if (loading) {
    return <div>Loading discussions...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl">Discussion Forum</h2>
          <p className="text-sm text-gray-600">Engage with students and teachers</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Discussion
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start New Discussion</DialogTitle>
              <DialogDescription>Ask questions or share insights</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateDiscussion} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="course">Course</Label>
                <Select
                  value={formData.courseId}
                  onValueChange={(value) => setFormData({ ...formData, courseId: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">Discussion Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="What's your question or topic?"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Provide more details..."
                  rows={4}
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Discussion</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Discussions List */}
        <div className="space-y-4">
          <h3 className="text-lg">All Discussions</h3>
          {discussions.length > 0 ? (
            discussions.map((discussion) => (
              <Card 
                key={discussion.id}
                className={`cursor-pointer hover:shadow-md transition-shadow ${
                  selectedDiscussion?.id === discussion.id ? 'ring-2 ring-indigo-500' : ''
                }`}
                onClick={() => setSelectedDiscussion(discussion)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-base">{discussion.title}</CardTitle>
                      <CardDescription>
                        {getCourseName(discussion.courseId)}
                      </CardDescription>
                    </div>
                    <MessageSquare className="w-5 h-5 text-gray-400" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Avatar className="w-6 h-6">
                      <AvatarFallback className="text-xs">
                        {getInitials(discussion.userName)}
                      </AvatarFallback>
                    </Avatar>
                    <span>{discussion.userName}</span>
                    <span>•</span>
                    <span className={discussion.userRole === 'teacher' ? 'text-indigo-600' : ''}>
                      {discussion.userRole}
                    </span>
                    <span>•</span>
                    <span>{new Date(discussion.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-gray-700 mt-2 line-clamp-2">{discussion.content}</p>
                  {discussion.replies && discussion.replies.length > 0 && (
                    <p className="text-xs text-gray-600 mt-2">
                      {discussion.replies.length} {discussion.replies.length === 1 ? 'reply' : 'replies'}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <p className="text-gray-500 mb-4">No discussions yet</p>
                <Button onClick={() => setIsCreateOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Start First Discussion
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Discussion Detail */}
        <div className="lg:sticky lg:top-4 h-fit">
          {selectedDiscussion ? (
            <Card>
              <CardHeader>
                <CardTitle>{selectedDiscussion.title}</CardTitle>
                <CardDescription>
                  {getCourseName(selectedDiscussion.courseId)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Original Post */}
                <div className="pb-4 border-b">
                  <div className="flex items-center gap-2 mb-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback>
                        {getInitials(selectedDiscussion.userName)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm">{selectedDiscussion.userName}</p>
                      <p className="text-xs text-gray-600">
                        {selectedDiscussion.userRole} • {new Date(selectedDiscussion.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-700">{selectedDiscussion.content}</p>
                </div>

                {/* Replies */}
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  <h4 className="text-sm">
                    Replies ({selectedDiscussion.replies?.length || 0})
                  </h4>
                  {selectedDiscussion.replies?.map((reply: any) => (
                    <div key={reply.id} className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Avatar className="w-6 h-6">
                          <AvatarFallback className="text-xs">
                            {getInitials(reply.userName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm">{reply.userName}</p>
                          <p className="text-xs text-gray-600">
                            {reply.userRole} • {new Date(reply.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-700">{reply.content}</p>
                    </div>
                  ))}
                </div>

                {/* Reply Input */}
                <div className="pt-4 border-t">
                  <div className="flex gap-2">
                    <Textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      rows={3}
                      className="flex-1"
                    />
                  </div>
                  <Button 
                    className="mt-2 w-full" 
                    onClick={() => handleReply(selectedDiscussion.id)}
                    disabled={!replyText.trim()}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Post Reply
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Select a discussion to view details</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
