import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API_URL, authHeaders } from "../lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import {
  Loader2,
  Trophy,
  Medal,
  Award,
  Star,
  TrendingUp,
  Flame,
} from "lucide-react";

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const response = await fetch(`${API_URL}/leaderboard`, { headers: authHeaders() });
      if (!response.ok) throw new Error("Failed to fetch leaderboard");
      const data = await response.json();
      setLeaderboard(data);
    } catch (error) {
      toast.error("Failed to load leaderboard");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-6 w-6 text-amber-500" />;
      case 2:
        return <Medal className="h-6 w-6 text-slate-400" />;
      case 3:
        return <Award className="h-6 w-6 text-orange-400" />;
      default:
        return <Star className="h-5 w-5 text-slate-300" />;
    }
  };

  const getRankBgClass = (rank) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200";
      case 2:
        return "bg-gradient-to-r from-slate-50 to-gray-50 border-slate-200";
      case 3:
        return "bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200";
      default:
        return "bg-white";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentUserRank = leaderboard.find(r => r.id === user?.id);

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in" data-testid="leaderboard-page">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
          <Trophy className="h-8 w-8 text-amber-500" />
          Leaderboard
        </h1>
        <p className="text-slate-500 mt-1">Monthly ranking resets on the 1st</p>
      </div>

      {/* Current User Rank */}
      {currentUserRank && (
        <Card className="mb-6 bg-primary/5 border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-bold text-lg">#{currentUserRank.rank}</span>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Your Ranking</p>
                  <p className="text-sm text-slate-500">Keep pushing to climb higher!</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-primary tabular-nums">{currentUserRank.points}</p>
                <p className="text-sm text-slate-500">points</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Points Guide */}
      <Card className="mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            How to Earn Points
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { action: "Clinic Visit", points: 1, color: "bg-slate-100" },
              { action: "Doctor Meeting", points: 3, color: "bg-blue-100" },
              { action: "Pitch Delivered", points: 5, color: "bg-indigo-100" },
              { action: "Sprint Sold", points: 20, color: "bg-amber-100" },
              { action: "Subscription", points: 50, color: "bg-emerald-100" },
              { action: "Enterprise Deal", points: 100, color: "bg-purple-100" },
            ].map((item) => (
              <div key={item.action} className={`${item.color} rounded-lg p-3 text-center`}>
                <p className="text-xl font-bold text-slate-900">+{item.points}</p>
                <p className="text-xs text-slate-600 mt-1">{item.action}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Leaderboard List */}
      {leaderboard.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Trophy className="h-12 w-12 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No rankings yet</h3>
            <p className="text-slate-500">Start logging activities to earn points!</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {leaderboard.map((rep) => (
                <div
                  key={rep.id}
                  className={`flex items-center justify-between p-4 ${getRankBgClass(rep.rank)} ${
                    rep.id === user?.id ? "bg-primary/5" : ""
                  }`}
                  data-testid={`leaderboard-row-${rep.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-10 h-10">
                      {rep.rank <= 3 ? (
                        getRankIcon(rep.rank)
                      ) : (
                        <span className="text-lg font-bold text-slate-400">#{rep.rank}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        rep.rank === 1 ? "bg-amber-100" :
                        rep.rank === 2 ? "bg-slate-200" :
                        rep.rank === 3 ? "bg-orange-100" :
                        "bg-slate-100"
                      }`}>
                        <span className={`font-bold ${
                          rep.rank === 1 ? "text-amber-700" :
                          rep.rank === 2 ? "text-slate-700" :
                          rep.rank === 3 ? "text-orange-700" :
                          "text-slate-600"
                        }`}>
                          {rep.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 flex items-center gap-2">
                          {rep.name}
                          {rep.id === user?.id && (
                            <Badge variant="outline" className="text-xs">You</Badge>
                          )}
                        </p>
                        {rep.rank <= 3 && (
                          <p className="text-xs text-slate-500">
                            {rep.rank === 1 ? "Leading the pack! 🔥" :
                             rep.rank === 2 ? "So close to the top!" :
                             "On the podium!"}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className={`text-xl font-bold tabular-nums ${
                        rep.rank === 1 ? "text-amber-600" :
                        rep.rank === 2 ? "text-slate-600" :
                        rep.rank === 3 ? "text-orange-600" :
                        "text-slate-900"
                      }`}>
                        {rep.points}
                      </p>
                      <p className="text-xs text-slate-500">points</p>
                    </div>
                    {rep.rank <= 3 && (
                      <TrendingUp className={`h-5 w-5 ${
                        rep.rank === 1 ? "text-amber-500" :
                        rep.rank === 2 ? "text-slate-400" :
                        "text-orange-400"
                      }`} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
