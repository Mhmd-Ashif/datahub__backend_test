const Announcement = require("../models/announcement");

const createAnnouncement = async (announcementData) => {
  const announcement = new Announcement(announcementData);
  return await announcement.save();
};

//get announscements for user
const getAnnouncements = async (userId, userType) => {
  return await Announcement.find({
    $and: [
      { startDate: { $lte: new Date() } },
      { endDate: { $gte: new Date() } },
      {
        $or: [{ seenBy: { $ne: userId } }, { seenBy: { $exists: false } }],
      },
      {
        $or: [{ audience: "all" }, { audience: userType }],
      },
    ],
  }).sort({ createdAt: -1 }); // Sort by newest first
};

const getAllAnnouncementsForAdmin = async () => {
  return await Announcement.find().sort({ createdAt: -1 });
};

const markAsSeen = async (announcementId, userId) => {
  return await Announcement.findByIdAndUpdate(
    announcementId,
    { $addToSet: { seenBy: userId } },
    { new: true }
  );
};

const deleteAnnouncement = async (announcementId) => {
  return await Announcement.findByIdAndDelete(announcementId);
};

module.exports = {
  createAnnouncement,
  getAnnouncements,
  getAllAnnouncementsForAdmin,
  markAsSeen,
  deleteAnnouncement,
};
