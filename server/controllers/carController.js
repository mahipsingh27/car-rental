import Car from "../models/Car.js";

export const listCars = async (req, res) => {
  try {
    const { search } = req.query;
    const available = {
      $or: [{ isAvailable: true }, { isAvailable: { $exists: false } }],
    };
    let q = available;
    if (search && String(search).trim()) {
      const s = String(search).trim();
      q = {
        $and: [
          available,
          {
            $or: [
              { brand: new RegExp(s, "i") },
              { model: new RegExp(s, "i") },
              { category: new RegExp(s, "i") },
              { location: new RegExp(s, "i") },
            ],
          },
        ],
      };
    }
    const cars = await Car.find(q).sort({ createdAt: -1 }).lean();
    res.json({ success: true, cars });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const getCarById = async (req, res) => {
  try {
    const car = await Car.findById(req.params.id).lean();
    if (!car) {
      return res.json({ success: false, message: "Car not found" });
    }
    res.json({ success: true, car });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};
